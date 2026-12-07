---
title: Edge Cluster
sidebar_label: Edge Cluster
hide_title: false
hide_table_of_contents: false
---

# Edge Cluster

边缘（Edge）服务器解决少数几路流有大量观众的场景。它为每路流只从源站拉一次，再把流发给这个边缘上的所有观众。

从SRS 8开始，边缘是Go proxy的一种模式，也就是开启了`PROXY_EDGE=on`的`srs-proxy`。C++的边缘，也就是SRS vhost的`cluster.mode remote`，已经删除了：SRS遇到这个配置会拒绝启动，并提示你参考本文。参考[Migrate from mode remote](#migrate-from-mode-remote)。

![](/img/doc-main-concepts-edge-001.png)

以下场景适合用边缘：

* 大量观众观看同样的几路流，比如CDN，源站对每个边缘的每路流只承担一个连接。
* 源站很贵，比如BGP服务器，而靠近观众的边缘服务器很便宜。
* 观众离源站很远：靠近观众的边缘只需要在长链路上拉一次流。

只有当每路流都必须拷贝到其他服务器，不管有没有人播放时，才应该改用[Forward](./forward.md)。

## Concepts

proxy边缘的工作方式如下：

* **播放时回源** — 一路流的第一个RTMP或HTTP-FLV观众，会触发一次从源站的拉流。这路流后面的观众，不论哪种协议，都共享这个拉流，所以源站每路流只看到一个播放。
* **缓存** — 边缘缓存流的metadata、音频和视频的sequence header，以及从最近一个关键帧开始的GOP。后加入的观众会先收到这些数据，所以第一帧就能马上解码。
* **每个观众的队列** — 每个观众有自己的队列，大约10秒的媒体数据。慢的观众如果队列溢出，或者写阻塞了30秒，会被关闭，其他观众继续播放。
* **最后一个观众离开后停止** — 最后一个观众离开后，边缘会保持拉流10秒（`PROXY_EDGE_LINGER`），这样重连的播放器可以复用它。之后拉流停止。
* **故障切换** — 拉流断开时，边缘会从另一个源站拉流，并保持它的观众。参考[Failover](#failover)。
* **推流** — 推到边缘的流会送到源站，边缘上这路流的观众通过拉流播放它。参考[Publish Through the Edge](#publish-through-the-edge)。

## Topology

观众连接边缘，边缘从源站拉流：

```text
                                             +--------------------+
RTMP viewers -----+                     +----+ SRS Origin Server  +
                  |   +-------------+   |    +--------------------+
                  +---+ srs-proxy   +---+
                  |   | PROXY_EDGE  |   |    +--------------------+
HTTP-FLV viewers -+   +-------------+   +----+ SRS Origin Server  +
                                             +--------------------+
```

* **源站** — 通过心跳注册到proxy的SRS服务器。proxy的负载均衡器为每路流选一个源站，所以只要这个源站存活，这路流就一直来自同一个源站。参考[Origins](#origins)。
* **边缘** — 一个或多个开启了`PROXY_EDGE=on`的proxy。每个proxy有自己的拉流：有三个边缘proxy时，源站对一路流最多看到三个播放。
* **源站集群** — 同一个proxy也是[源站集群](./origin-cluster.md)：有多个源站时，它把流分散到这些源站上。

## Quick Start

编译proxy，需要Go 1.25以上版本，得到`bin/srs-proxy`：

```bash
git clone https://github.com/ossrs/srs.git
cd srs && make bin/srs-proxy
```

以边缘模式启动proxy：

```bash
env PROXY_EDGE=on PROXY_RTMP_SERVER=1935 PROXY_HTTP_SERVER=8080 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory \
    ./bin/srs-proxy
```

启动一个源站，它会注册到proxy的`12025`端口：

```bash
docker run --rm -it --net=host \
  --env SRS_RTMP_LISTEN=19351 --env SRS_HTTP_API_ENABLED=on --env SRS_HTTP_API_LISTEN=19851 \
  --env SRS_HTTP_SERVER_ENABLED=on --env SRS_HTTP_SERVER_LISTEN=8081 \
  --env SRS_VHOST_HTTP_REMUX_ENABLED=on \
  --env SRS_HEARTBEAT_ENABLED=on --env SRS_HEARTBEAT_INTERVAL=9 --env SRS_HEARTBEAT_DEVICE_ID=origin1 \
  --env SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register --env SRS_HEARTBEAT_PORTS=on \
  ossrs/srs:8 ./objs/srs -e
```

> Note: `--net=host`只在Linux下可用。源站在心跳中上报自己的IP，proxy必须能通过这个IP访问源站。

通过边缘推流：

```bash
ffmpeg -re -i ./trunk/doc/source.flv -c copy -f flv rtmp://localhost/live/livestream
```

从边缘播放，可以同时打开多个播放器：

```bash
ffplay rtmp://localhost/live/livestream
ffplay http://localhost:8080/live/livestream.flv
```

查看源站：不管有多少播放器，它只有一个推流和一个播放，也就是边缘的拉流：

```bash
curl -s http://localhost:19851/api/v1/clients
```

## Config

proxy使用环境变量配置，不用配置文件。边缘的环境变量对proxy的所有流和vhost都生效：

| 环境变量 | 取值 | 默认值 | 说明 |
|---|---|---|---|
| `PROXY_EDGE` | `on`、`off` | `off` | 开启边缘。关闭时，每个观众各自连接源站。 |
| `PROXY_EDGE_PROTOCOL` | `rtmp`、`flv`、`flvs` | `rtmp` | 边缘从源站拉流的方式：RTMP、HTTP-FLV或HTTPS-FLV。参考[FLV Upstream](#flv-upstream)。 |
| `PROXY_EDGE_FOLLOW_CLIENT` | `on`、`off` | `off` | 用触发拉流的观众的协议来拉流。参考[Follow Client](#follow-client)。 |
| `PROXY_EDGE_VHOST` | 主机名 | 空 | 不管观众用哪个vhost，都从源站的这个vhost拉流。为空时保持观众的vhost。参考[Transform Vhost](#transform-vhost)。 |
| `PROXY_EDGE_GOP_CACHE` | `on`、`off` | `on` | 为后加入的观众缓存GOP。关闭时，后加入的观众收到metadata和sequence header后，要等下一个关键帧。 |
| `PROXY_EDGE_LINGER` | Go的时长，比如`10s`或`500ms` | `10s` | 最后一个观众离开后，边缘保持这路流的拉流多久，这样重连的播放器可以复用它。 |

遇到其他取值，proxy会拒绝启动，即使是`PROXY_EDGE=off`：

* 开关只接受小写的`on`或`off`。
* `PROXY_EDGE_PROTOCOL`只接受`rtmp`、`flv`或`flvs`。
* `PROXY_EDGE_VHOST`只能是主机名，不能带端口、路径或查询参数。
* `PROXY_EDGE_LINGER`必须是带单位的正数时长。

proxy的其他环境变量，比如端口和Redis负载均衡器，参考[源站集群](./origin-cluster.md#config)。

## Origins

边缘从proxy负载均衡器为这路流选中的源站拉流。有两种方式告诉proxy有哪些源站：

* **心跳** — 每个SRS源站自己注册，配置`SRS_HEARTBEAT_ENABLED=on`、`SRS_HEARTBEAT_PORTS=on`，并把`SRS_HEARTBEAT_URL`设置为proxy的`http://<proxy>:12025/api/v1/srs/register`。多个源站并且需要故障切换时用这种方式。
* **默认后端** — 一个固定的源站，没有心跳，比如其他的RTMP服务器：
  * `PROXY_DEFAULT_BACKEND_ENABLED=on`
  * `PROXY_DEFAULT_BACKEND_IP`和`PROXY_DEFAULT_BACKEND_RTMP`，它的IP和RTMP端口。
  * `PROXY_DEFAULT_BACKEND_HTTP`，它的HTTP端口，用于HTTP-FLV拉流。
  * `PROXY_DEFAULT_BACKEND_HTTPS`，它的HTTPS端口，用于HTTPS-FLV拉流。

心跳会上报源站的端口：

* `rtmp`，用于RTMP拉流。
* `http`，HTTP服务器，用于HTTP-FLV拉流。
* `https`，HTTPS服务器，开启`SRS_HTTP_SERVER_HTTPS_ENABLED=on`时上报，用于HTTPS-FLV拉流。

有多个proxy时，请使用Redis负载均衡器，这样每个proxy对一路流会选中同一个源站。参考[源站集群](./origin-cluster.md)。

## Failover

拉流断开时，边缘会从另一个源站拉这路流，观众保持连接：

* **什么算失败** — 源站连不上，或者和源站的连接断开。
* **下一个源站** — 连接断开时，边缘会重新从这路流的源站拉流，它的推流可能还在这个源站上。源站连不上时，边缘向负载均衡器要这路流的另一个源站，排除所有连不上的源站。只有一个源站时，比如默认后端，它会重试这个源站，源站重启后就能恢复。
* **重试** — 播放了1秒或更久的拉流断开后，边缘等100毫秒再拉。一次尝试失败后，或者拉流在第一秒内就断开，比如源站在反复重启，边缘等1秒再试。
* **放弃** — 如果拉流持续失败30秒，没有一次拉流播放满1秒，边缘会关闭这路流的观众，让播放器重连或者报错。C++的边缘则会一直重试。
* **新的流状态** — 新的拉流开始时，边缘会清空缓存。每个观众，以及之后加入的观众，都会收到新源站的metadata、sequence header和GOP。
* **时间戳** — 新的拉流延续观众收到的时间线：边缘平移新源站的时间戳，让它的第一个消息接在观众收到的最后一个时间戳之后，所以故障切换时观众不会看到时间戳跳回零或者向前跳。

新的源站必须有这路流：

* 编码器通过边缘推流时，它的源站挂了它会重连，并推到拉流切换到的那个源站。
* 同一路流推到了多个源站时，拉流会马上切换到其中一个。
* 还没有这路流的源站会挂起这个拉流，直到流推上来，和它挂起任何播放器一样。

源站上的推流停止不算失败：源站会挂起拉流，流重新推上来后观众继续播放。

## FLV Upstream

边缘默认用RTMP拉流。若要拉源站的HTTP-FLV或HTTPS-FLV，设置`PROXY_EDGE_PROTOCOL`：

* `flv` — 从源站的`http`端口拉`http://<origin>:<http port>/<app>/<stream>.flv`。
* `flvs` — 从源站的`https`端口拉`https://<origin>:<https port>/<app>/<stream>.flv`。用`SRS_HTTP_SERVER_HTTPS_ENABLED=on`开启源站的HTTPS服务器，这样它的心跳会上报这个端口。

FLV拉流的工作方式：

* **Host** — 请求的Host是流的vhost，和RTMP的tcUrl携带vhost一样。默认vhost时，Host是源站的地址。
* **查询参数** — 触发拉流的观众的查询参数会带给源站。
* **证书** — 不校验源站的证书，C++的边缘也不校验：源站通过IP访问，一般使用SRS的自签名证书。
* **观众** — 边缘仍然从这个拉流同时服务RTMP和HTTP-FLV观众。

用FLV拉流时，请关闭源站的`guess_has_av`：

```bash
--env SRS_VHOST_HTTP_REMUX_GUESS_HAS_AV=off
```

`guess_has_av`默认开启，此时源站根据它发出的最初几个消息，来设置FLV头的音频和视频标志。如果观众在流推上来之前就触发了拉流，最初的消息可能没有音频，源站会在FLV流中去掉音频，观众就只有视频。设置`guess_has_av off`后，源站会同时设置两个标志，音频就能到达。

## Follow Client

设置`PROXY_EDGE_FOLLOW_CLIENT=on`后，由触发拉流的观众决定拉流的协议：

* RTMP观众触发RTMP拉流。
* HTTP-FLV观众触发HTTP-FLV拉流，即使设置了`PROXY_EDGE_PROTOCOL=flvs`，因为proxy只通过普通的HTTP服务观众。

之后任何协议的观众都加入这个拉流。开启follow client后，不使用`PROXY_EDGE_PROTOCOL`。

## Transform Vhost

CDN一般推流和播放使用不同的域名，比如`up.example.com`和`down.example.com`，而源站上这路流只有一个vhost。

设置`PROXY_EDGE_VHOST`，从源站的这个vhost拉所有的流：

```bash
env PROXY_EDGE=on PROXY_EDGE_VHOST=origin.example.com ... ./bin/srs-proxy
```

变化如下：

* **拉流** — 观众tcUrl中的主机名换成这个vhost，端口保留，所以`rtmp://down.example.com/live`会拉`rtmp://origin.example.com/live`。FLV拉流把这个vhost作为Host发送。
* **共享** — 所有域名的观众共享这路流的一个拉流。
* **推流** — RTMP推流的tcUrl也同样转换，所以它会推到观众拉的那路流。
* **保留** — app、流名称和它的查询参数。

这个环境变量对整个proxy生效。不支持C++边缘的`[vhost]`变量：若要保持每个观众的vhost，请让`PROXY_EDGE_VHOST`为空。

## Publish Through the Edge

编码器可以推流到边缘，边缘把流送到源站：

* **源站** — 推流会送到负载均衡器为这路流选中的源站，也就是这路流观众的拉流所用的源站。边缘上这路流的观众通过拉流播放它。
* **Vhost** — 设置了`PROXY_EDGE_VHOST`时，RTMP推流会带着这个vhost到源站。
* **故障切换** — 选中的源站连不上时，RTMP推流会改推到另一个源站，排除所有连不上的源站，直到连上一个或者没有源站可选。源站有响应但拒绝推流时，比如这路流已经有推流了，不会重试。
* **其他协议** — WebRTC（WHIP）和SRT推流和关闭边缘时一样送到源站，使用它们自己的vhost。

边缘不保留推流的本地副本：推流总在源站上，观众总是读拉流。

## HTTP Hooks

边缘为所有观众只拉一次流，所以源站的`on_play`只能看到这个拉流，带的是触发拉流的观众的参数，它的`on_stop`在最后一个观众离开约10秒（`PROXY_EDGE_LINGER`）后才到。要检查每个观众，请使用proxy自己的回调`PROXY_HOOKS_ON_PLAY`和`PROXY_HOOKS_ON_STOP`：边缘在每个RTMP和HTTP-FLV观众加入拉流前调用`on_play`，在它离开时调用`on_stop`。参考[proxy的HTTP回调](./origin-cluster.md#http-hooks)。

用proxy的回调检查每个观众时，不要在源站的`on_play`中再次为边缘的拉流检查token，或者按IP放行边缘。拉流重试时使用触发拉流的观众的token，所以会过期或只能用一次的token会让源站拒绝重试，并关闭这路流的所有观众。

## Viewers Not on the Edge

边缘服务RTMP和HTTP-FLV观众。其他观众和关闭边缘时一样，每个观众一个连接到源站：

* HTTP-TS、AAC和MP3观众。C++的边缘曾经从它的拉流服务这些观众。
* HLS，proxy按流代理HLS。参考[HLS Edge](#hls-edge)。
* WebRTC（WHEP）和SRT观众。参考[WebRTC Edge](#webrtc-edge)。

## Dropped from the C++ Edge

C++边缘的这些功能，proxy边缘没有：

* **`token_traverse`** — 源站会检查边缘的每个观众。每路流只有一个拉流时，源站只能看到触发拉流的观众和它的参数，所以无法在源站检查每个观众。请改用proxy的回调检查每个观众。参考[HTTP Hooks](#http-hooks)。
* **`debug_srs_upnode`** — proxy不向源站发送SRS的调试信息。
* **RTMP重定向** — C++边缘会跟随旧版源站集群（`origin_cluster`和`coworkers`）的RTMP重定向。proxy边缘不跟随：它的负载均衡器不记录每个源站上有哪些流。请通过proxy推流，这样一路流的推流和拉流会落到同一个源站。
* **`origin a b c`列表** — 改为让源站通过心跳注册到proxy。参考[Origins](#origins)。
* **按vhost的边缘配置** — 边缘的环境变量对整个proxy生效。

## Migrate from mode remote

SRS 8会拒绝`cluster.mode remote`的配置，以及`cluster`中的边缘配置项`origin`、`vhost`、`debug_srs_upnode`、`protocol`和`follow_client`。它也拒绝环境变量`SRS_VHOST_CLUSTER_MODE=remote`、`SRS_VHOST_CLUSTER_ORIGIN`和`SRS_VHOST_CLUSTER_PROTOCOL`。`mode local`仍然可以加载。

把C++边缘迁移到proxy：

1. 删除边缘vhost的`cluster`配置，或者只保留`mode local`。
2. 在原来运行边缘的地方，用`PROXY_EDGE=on`运行`srs-proxy`，使用同样的端口，比如`PROXY_RTMP_SERVER=1935`和`PROXY_HTTP_SERVER=8080`。
3. 让每个源站通过心跳注册到proxy，或者只有一个源站时设置默认后端。参考[Origins](#origins)。
4. 把原来的配置项对应到环境变量：

| C++边缘 | proxy边缘 |
|---|---|
| `mode remote;` | `PROXY_EDGE=on` |
| `origin 10.0.0.1:1935 10.0.0.2:1935;` | 源站通过心跳注册 |
| `protocol flv;` | `PROXY_EDGE_PROTOCOL=flv` |
| `follow_client on;` | `PROXY_EDGE_FOLLOW_CLIENT=on` |
| `vhost origin.example.com;` | `PROXY_EDGE_VHOST=origin.example.com` |
| 边缘vhost的`gop_cache` | `PROXY_EDGE_GOP_CACHE` |
| `token_traverse on;` | `PROXY_HOOKS_ON_PLAY`，参考[HTTP Hooks](#http-hooks) |
| `debug_srs_upnode on;` | 已删除 |
| 边缘vhost的`http_hooks` | `PROXY_HOOKS_ON_*`，参考[HTTP Hooks](#http-hooks) |

5. 使用`PROXY_EDGE_PROTOCOL=flv`或`flvs`时，请关闭源站的`guess_has_av`。参考[FLV Upstream](#flv-upstream)。

## HLS Edge

边缘不缓存HLS。proxy把HLS请求转发给这路流的源站，由源站生成HLS文件。

若要给大量观众分发HLS，请用NGINX或其他HTTP缓存来缓存源站的HTTP服务器。参考[HLS集群](./sample-hls-cluster.md)和[Nginx for HLS](./nginx-for-hls.md)。

## WebRTC Edge

边缘还不支持WebRTC的分发：proxy的每个WHEP观众在源站都有自己的会话。若要把大量WebRTC流分散到多个源站，请使用[源站集群](./origin-cluster.md)。

## Examples

* [RTMP边缘集群](./sample-rtmp-cluster.md)
* [HTTP-FLV边缘集群](./sample-http-flv-cluster.md)
* [RTMP源站集群](./sample-origin-cluster.md)

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/edge)
