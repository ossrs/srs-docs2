---
title: Origin Cluster
sidebar_label: Origin Cluster
hide_title: false
hide_table_of_contents: false
---

# Origin Cluster

SRS源站集群是一组源站服务器，用于大量流的场景。

新的源站集群被设计为一组proxy server，负载均衡到后端的一组独立源站服务器，
详情请参考[Discussion #3634](https://github.com/ossrs/srs/discussions/3634)。
如果您想使用旧的源站集群，请切换到SRS 6.0之前的版本。

## Introduction

您可以部署多个SRS源服务器，以处理大量流。proxy server用作这些源服务器的负载均衡器：

```text
                                       +--------------------+
                               +-------+ SRS Origin Server  +
                               +       +--------------------+
                               +
+-----------------------+      +       +--------------------+
+ SRS Proxy(Deployment) +------+-------+ SRS Origin Server  +
+-----------------------+      +       +--------------------+
                               +
                               +       +--------------------+
                               +-------+ SRS Origin Server  +
                                       +--------------------+
```

源站集群还增强了源服务器的可扩展性。例如，使用200个后端SRS源服务器，可以支持100个WebRTC流媒体，每个流媒体有200个观众，
总共有20,000个连接。如果您在具有大量CPU核心的服务器上部署此集群，它将成为一个非常强大的媒体服务器。

> Note：您还可以部署多个proxy server，或代理到其他媒体服务器，详细信息请参见[Design](#design)。若每路流有大量观众，请开启proxy server的边缘模式，参考[Edge](./edge.md)。

proxy server支持几乎所有SRS协议，包括RTMP、HTTP-FLV、HLS、WebRTC和SRT。详情请参见[Protocols](#protocols)。

## Build

要构建proxy server，您需要安装Go 1.25以上版本。然后，您可以通过以下命令构建proxy server，
下面的命令会编译出可执行的二进制`bin/srs-proxy`：

```bash
git clone https://github.com/ossrs/srs.git
cd srs && make
```

> Note: 您也可以在构建之前运行 `go mod download` 来下载依赖项。

我们将在未来支持Docker镜像，或将proxy server集成到Oryx项目中。

## Legacy

从SRS 7.0及以上版本开始，新的Origin集群基于proxy server，而不是旧的MESH架构SRS服务器。
如果你需要使用旧的Origin集群，可以切换到SRS 6.0版本。

## RTMP Origin Cluster

要使用RTMP源站集群，您需要部署proxy server和源服务器。首先，启动proxy server：

```bash
env PROXY_RTMP_SERVER=1935 PROXY_HTTP_SERVER=8080 \
    PROXY_HTTP_API=1985 PROXY_WEBRTC_SERVER=8000 PROXY_SRT_SERVER=10080 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory ./bin/srs-proxy
```

> Note: 这里我们使用内存负载均衡器，如果您想运行多个proxy server，可以切换到 `redis`。

然后，部署三个源服务器，每个服务器在单独的终端中运行，通过端口 `12025` 连接到proxy server：

```bash
env SRS_RTMP_LISTEN=19351 SRS_HTTP_API_ENABLED=on SRS_HTTP_API_LISTEN=19851 \
    SRS_HTTP_SERVER_ENABLED=on SRS_HTTP_SERVER_LISTEN=8081 \
    SRS_RTC_SERVER_ENABLED=on SRS_RTC_SERVER_LISTEN=8001 \
    SRS_SRT_SERVER_ENABLED=on SRS_SRT_SERVER_LISTEN=10081 \
    SRS_SRT_SERVER_TSBPDMODE=off SRS_SRT_SERVER_TLPKTDROP=off \
    SRS_HEARTBEAT_ENABLED=on SRS_HEARTBEAT_INTERVAL=9 SRS_HEARTBEAT_DEVICE_ID=origin1 \
    SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register SRS_HEARTBEAT_PORTS=on \
    SRS_VHOST_HTTP_REMUX_ENABLED=on SRS_VHOST_HLS_ENABLED=on \
    SRS_VHOST_RTC_ENABLED=on SRS_VHOST_RTC_RTMP_TO_RTC=on SRS_VHOST_RTC_RTC_TO_RTMP=on \
    SRS_VHOST_SRT_ENABLED=on SRS_VHOST_SRT_SRT_TO_RTMP=on \
    ./objs/srs -e
```

```bash
env SRS_RTMP_LISTEN=19352 SRS_HTTP_API_ENABLED=on SRS_HTTP_API_LISTEN=19853 \
    SRS_HTTP_SERVER_ENABLED=on SRS_HTTP_SERVER_LISTEN=8082 \
    SRS_RTC_SERVER_ENABLED=on SRS_RTC_SERVER_LISTEN=8002 \
    SRS_SRT_SERVER_ENABLED=on SRS_SRT_SERVER_LISTEN=10082 \
    SRS_SRT_SERVER_TSBPDMODE=off SRS_SRT_SERVER_TLPKTDROP=off \
    SRS_HEARTBEAT_ENABLED=on SRS_HEARTBEAT_INTERVAL=9 SRS_HEARTBEAT_DEVICE_ID=origin2 \
    SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register SRS_HEARTBEAT_PORTS=on \
    SRS_VHOST_HTTP_REMUX_ENABLED=on SRS_VHOST_HLS_ENABLED=on \
    SRS_VHOST_RTC_ENABLED=on SRS_VHOST_RTC_RTMP_TO_RTC=on SRS_VHOST_RTC_RTC_TO_RTMP=on \
    SRS_VHOST_SRT_ENABLED=on SRS_VHOST_SRT_SRT_TO_RTMP=on \
    ./objs/srs -e
```

```bash
env SRS_RTMP_LISTEN=19353 SRS_HTTP_API_ENABLED=on SRS_HTTP_API_LISTEN=19852 \
    SRS_HTTP_SERVER_ENABLED=on SRS_HTTP_SERVER_LISTEN=8083 \
    SRS_RTC_SERVER_ENABLED=on SRS_RTC_SERVER_LISTEN=8003 \
    SRS_SRT_SERVER_ENABLED=on SRS_SRT_SERVER_LISTEN=10083 \
    SRS_SRT_SERVER_TSBPDMODE=off SRS_SRT_SERVER_TLPKTDROP=off \
    SRS_HEARTBEAT_ENABLED=on SRS_HEARTBEAT_INTERVAL=9 SRS_HEARTBEAT_DEVICE_ID=origin3 \
    SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register SRS_HEARTBEAT_PORTS=on \
    SRS_VHOST_HTTP_REMUX_ENABLED=on SRS_VHOST_HLS_ENABLED=on \
    SRS_VHOST_RTC_ENABLED=on SRS_VHOST_RTC_RTMP_TO_RTC=on SRS_VHOST_RTC_RTC_TO_RTMP=on \
    SRS_VHOST_SRT_ENABLED=on SRS_VHOST_SRT_SRT_TO_RTMP=on \
    ./objs/srs -e
```

> Note: 源服务器是独立的，因此建议将它们作为部署（Deployments）在Kubernetes（K8s）中部署。

现在，您可以将RTMP流发布到proxy server：

```bash
ffmpeg -re -i doc/source.flv -c copy -f flv rtmp://localhost/live/livestream
```

并从proxy server播放RTMP流：

```bash
ffplay rtmp://localhost/live/livestream
```

或者从proxy server播放HTTP-FLV流：

```bash
ffplay http://localhost:8080/live/livestream.flv
```

或者从proxy server播放HLS流：

```bash
ffplay http://localhost:8080/live/livestream.m3u8
```

或者通过[WHEP Player](http://localhost:8080/players/whep.html)从proxy server播放WebRTC流。

您也可以使用VLC或其他播放器播放proxy server中的流。

## WebRTC Origin Cluster

要使用WebRTC源站集群，您需要部署proxy server和源服务器。首先，启动proxy server：

```bash
env PROXY_RTMP_SERVER=1935 PROXY_HTTP_SERVER=8080 \
    PROXY_HTTP_API=1985 PROXY_WEBRTC_SERVER=8000 PROXY_SRT_SERVER=10080 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory ./bin/srs-proxy
```

> Note: 这里我们使用内存负载均衡器，如果您想运行多个proxy server，可以切换到 `redis`。

然后，部署[RTMP Origin Cluster](#rtmp-origin-cluster)中的三个源服务器，通过端口 `12025` 连接到proxy server。

> Note: 源服务器是独立的，因此建议将它们作为部署（Deployments）在Kubernetes（K8s）中部署。

现在，您可以通过 [WHIP Publisher](http://localhost:8080/players/whip.html) 将 WebRTC 流发布到proxy server。

并通过 [WHEP 播放器](http://localhost:8080/players/whep.html) 从proxy server播放 WebRTC 流。

或者从proxy server播放 RTMP 流：

```bash
ffplay rtmp://localhost/live/livestream
```

或者从proxy server播放 HTTP-FLV 流：

```bash
ffplay http://localhost:8080/live/livestream.flv
```

或者从proxy server播放 HLS 流：

```bash
ffplay http://localhost:8080/live/livestream.m3u8
```

您也可以使用 VLC 或其他播放器播放proxy server中的流。

## SRT Origin Cluster

要使用 SRT 源站集群，您需要部署proxy server和源服务器。首先，启动proxy server：

```bash
env PROXY_RTMP_SERVER=1935 PROXY_HTTP_SERVER=8080 \
    PROXY_HTTP_API=1985 PROXY_WEBRTC_SERVER=8000 PROXY_SRT_SERVER=10080 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory ./bin/srs-proxy
```

> Note: 这里我们使用内存负载均衡器，如果您想运行多个proxy server，可以切换到 `redis`。

然后，部署[RTMP Origin Cluster](#rtmp-origin-cluster)中的三个源服务器，通过端口 `12025` 连接到proxy server。

> Note: 源服务器是独立的，因此建议将它们作为部署（Deployments）在Kubernetes（K8s）中部署。

现在，您可以将 SRT 流发布到proxy server：

```bash
ffmpeg -re -i ./doc/source.flv -c copy -pes_payload_size 0 -f mpegts \
  'srt://127.0.0.1:10080?streamid=#!::r=live/livestream,m=publish'
```

并从proxy server播放 SRT 流：

```bash
ffplay 'srt://127.0.0.1:10080?streamid=#!::r=live/livestream,m=request'
```

或者从proxy server播放 RTMP 流：

```bash
ffplay rtmp://localhost/live/livestream
```

或者从proxy server播放 HTTP-FLV 流：

```bash
ffplay http://localhost:8080/live/livestream.flv
```

或者从proxy server播放 HLS 流：

```bash
ffplay http://localhost:8080/live/livestream.m3u8
```

或者通过 [WHEP Player](http://localhost:8080/players/whep.html) 从proxy server播放 WebRTC 流。

您也可以使用 VLC 或其他播放器播放proxy server中的流。

## Config

proxy server通过环境变量配置。代理后端服务器支持的环境变量有：

* `PROXY_HTTP_API`: HTTP API 端口，代理到 SRS 源服务器。默认：`11985`
* `PROXY_HTTP_SERVER`: HTTP 流媒体服务器，代理到 SRS 源服务器。默认：`18080`
* `PROXY_RTMP_SERVER`: RTMP 服务器，代理到 SRS 源服务器。默认：`11935`
* `PROXY_WEBRTC_SERVER`: WebRTC 服务器，通过 UDP 协议代理到 SRS 源服务器。默认：`18000`
* `PROXY_SRT_SERVER`: SRT 服务器，代理到 SRS 源服务器。默认：`20080`

以下环境变量是关于proxy server本身的：

* `PROXY_SYSTEM_API`: 系统 API 端口，允许源服务器向proxy server注册服务。默认：`12025`
* `PROXY_STATIC_FILES`: 静态网页服务器的文件目录，如播放器。默认：`./trunk/research`
* `PROXY_LOAD_BALANCER_TYPE`: 负载均衡类型，`memory` 或 `redis`。默认：`memory`

对于 Redis 负载均衡器，您需要设置以下环境变量：

* `PROXY_REDIS_HOST`: Redis 主机。默认：`127.0.0.1`
* `PROXY_REDIS_PORT`: Redis 端口。默认：`6379`
* `PROXY_REDIS_PASSWORD`: Redis 密码。默认为空，无密码。
* `PROXY_REDIS_DB`: Redis 数据库。默认：`0`

为了调试，proxy server将代理到默认的源服务器，您可以设置以下环境变量：

* `PROXY_DEFAULT_BACKEND_ENABLED`: 是否启用默认后端源服务器。默认：`off`
* `PROXY_DEFAULT_BACKEND_IP`: 默认后端 IP。默认：`127.0.0.1`
* `PROXY_DEFAULT_BACKEND_RTMP`: 默认后端 RTMP 端口。默认：`1935`
* `PROXY_DEFAULT_BACKEND_HTTP`: 默认后端 HTTP 端口。可选，没有默认值。
* `PROXY_DEFAULT_BACKEND_HTTPS`: 默认后端 HTTPS 端口，边缘用它拉取HTTPS-FLV。可选，没有默认值。
* `PROXY_DEFAULT_BACKEND_RTC`: 默认后端 WebRTC 端口，通过 UDP。默认：`8000`
* `PROXY_DEFAULT_BACKEND_SRT`: 默认后端 SRT 端口。默认：`10080`
* `PROXY_DEFAULT_BACKEND_API`: 默认后端 API 端口。默认：`1985`

> 注意：默认后端源服务器是为任何 RTMP 服务器（如 nginx-rtmp）设计的，它不需要源服务器向proxy server注册。

边缘模式为每路流只回源拉一次，再分发给它所有的RTMP和HTTP-FLV观众，它有自己的环境变量：

* `PROXY_EDGE`: 是否开启边缘模式。默认：`off`
* `PROXY_EDGE_PROTOCOL`、`PROXY_EDGE_FOLLOW_CLIENT`、`PROXY_EDGE_VHOST`、`PROXY_EDGE_GOP_CACHE` 和 `PROXY_EDGE_LINGER`：参考[Edge](./edge.md#config)。

proxy server的HTTP回调，参考[HTTP Hooks](#http-hooks)：

* `PROXY_HOOKS_ON_PUBLISH`、`PROXY_HOOKS_ON_UNPUBLISH`、`PROXY_HOOKS_ON_PLAY` 和 `PROXY_HOOKS_ON_STOP`：每个回调的URL，多个URL用空格分隔。默认为空，不回调。
* `PROXY_HLS_SESSION_TTL`：HLS观众最后一次请求后保持多久，之后调用`on_stop`，参考[HLS](#hls)。默认：`120s`

## HTTP Hooks

proxy server可以用自己的HTTP回调检查客户端，和SRS的`http_hooks`一样：

```bash
env PROXY_HOOKS_ON_PUBLISH=http://127.0.0.1:8085/api/v1/streams \
    PROXY_HOOKS_ON_UNPUBLISH=http://127.0.0.1:8085/api/v1/streams \
    PROXY_HOOKS_ON_PLAY=http://127.0.0.1:8085/api/v1/sessions \
    PROXY_HOOKS_ON_STOP=http://127.0.0.1:8085/api/v1/sessions \
    ./bin/srs-proxy
```

* **所有协议**：RTMP、HTTP-FLV、HTTP-TS、HLS、WebRTC（WHIP和WHEP）以及SRT。
* **`on_publish`和`on_play`**：客户端到达源服务器之前，proxy server依次请求每个URL。任何一个URL拒绝，客户端就被拒绝：RTMP断开连接，HTTP、HLS、WHIP和WHEP返回`403 Forbidden`，SRT在握手中被拒绝。
* **`on_unpublish`和`on_stop`**：允许的客户端结束后，proxy server请求每个URL，失败只打日志。WebRTC会话在通过任一proxy server的DELETE时，或`PROXY_RTC_SESSION_TTL`内任一proxy server都没有收到包时结束；SRT连接在shutdown时，或30秒没有包时结束；HLS观众在`PROXY_HLS_SESSION_TTL`内没有请求时结束。
* **HLS**：`on_play`在观众会话的第一个播放列表请求时调用，参考[HLS](#hls)。
* **请求和响应**：和SRS一样，请求包括`action`、`client_id`、`type`（例如`fmle-publish`、`rtmp-play`、`flv-play`、`hls-play`、`rtc-publish`或`srt-play`）、`ip`、`vhost`、`app`、`stream`、`tcUrl`、`param`和`stream_url`。HTTP 200并返回`0`，或返回`"code": 0`的JSON对象，表示允许；其他响应，或5秒内没有响应，表示拒绝。

proxy server的回调和源服务器的`http_hooks`相互独立：可以只配置其中一个，也可以都配置，对客户端检查两次。

## HLS

proxy server为每个HLS观众创建单独的会话，和SRS的`hls_ctx on`一样：

* **开始**：没有会话的播放列表请求会创建会话：proxy server调用`on_play`，然后把播放器重定向到带会话`spbhid`的同一个播放列表，例如`livestream.m3u8?spbhid=xxx`。播放器会跟随重定向。
* **切片**：proxy server在播放列表的每个切片URL上加上`spbhid`，这样观众的切片请求能找到它的会话。`spbhid`未知的切片请求返回`404 Not Found`。
* **多个proxy server**：使用Redis负载均衡器时，每个proxy server都能服务每个会话，所以proxy server前面的负载均衡器可以把观众的每个请求发给任意一个proxy server。
* **结束**：会话在`PROXY_HLS_SESSION_TTL`内任一proxy server都没有收到请求时结束，由创建会话的proxy server调用`on_stop`。
* **只有一种模式**：不管有没有配置回调，proxy server都这样服务HLS。它没有SRS的`hls_ctx off`和`hls_ts_ctx off`那样使用普通URL的模式，所以每个切片URL对每个观众都不同，proxy server前面的HLS缓存（例如NGINX）总是不命中。
* **没有缓存**：proxy server不缓存播放列表和切片，每个请求都转发到源服务器。

## Authentication

通过以下环境变量配置proxy server的注册API鉴权：

* `PROXY_HTTP_API_AUTH_ENABLED`: 是否对源服务器的注册请求进行鉴权。默认：`off`
* `PROXY_HTTP_API_AUTH_TYPE`: 鉴权类型。开启鉴权时，proxy server要求类型为`bearer`。
* `PROXY_HTTP_API_AUTH_TOKEN`: proxy server注册API所接受的Bearer token。开启鉴权时必须配置。

通过以下环境变量配置每个SRS源服务器对其心跳请求进行鉴权：

* `SRS_HEARTBEAT_AUTH_ENABLED`: SRS源服务器是否对其心跳请求进行鉴权。默认：`off`
* `SRS_HEARTBEAT_AUTH_TYPE`: 心跳鉴权类型。若proxy server已开启鉴权，此处应使用`bearer`。
* `SRS_HEARTBEAT_AUTH_TOKEN`: SRS源服务器发送的凭据，应设置为proxy server的`PROXY_HTTP_API_AUTH_TOKEN`。它与保护源服务器自身HTTP API的`SRS_HTTP_API_AUTH_TOKEN`是相互独立的。

## Design

proxy server与 SRS 源服务器一起工作，流媒体流程如下：

```text
Client ----> Proxy Server ---> Origin Servers
Client ---> LB --> Proxy Servers --> Origin Servers

OBS/FFmpeg --RTMP--> K8s(Service) --Proxy--> SRS(pod A)

Browsers --FLV/HLS/SRT--> K8s(Service) --Proxy--> SRS(pod A)

Browsers --+---HTTP-API--> K8s(Service) --Proxy--> SRS(pod A)
           +---WebRTC----> K8s(Service) --Proxy--> SRS(pod A)
```

> Note: 此proxy server可以部署在 Kubernetes (K8s) 中，并可以将流量路由到 SRS 源服务器。proxy server充当负载均衡器，
> 将负载分配到源服务器。您也可以在没有 Kubernetes 的情况下使用proxy server。

这是与 Kubernetes (K8s) 系统一起工作的详细部署过程：

```text
                         +-----------------------+
                     +---+ SRS Proxy(Deployment) +------+---------------------+
+-----------------+  |   +-----------+-----------+      +                     +
| LB(K8s Service) +--+               +(Redis/MESH)      + SRS Origin Servers  +
+-----------------+  |   +-----------+-----------+      +    (Deployment)     +
                     +---+ SRS Proxy(Deployment) +------+---------------------+
                         +-----------------------+
```

> Note: 有多个proxy server，因此它们需要 Redis 或 MESH 来同步其状态。MESH 意味着proxy server相互连接以同步状态，并应作为 
> StatefulSet 在 Kubernetes (K8s) 中部署。推荐使用 Redis 解决方案，因为proxy server可以作为 Deployment 在 K8s 中部署，
> 并且您还可以使用 Redis 集群以实现高可用性。

> Note: 有多个源服务器，它们作为 Deployment 在 Kubernetes (K8s) 中部署，因为源服务器之间无需同步状态。这些源服务器是完全独立的，
> 使系统非常健壮。请注意，这与 SRS 6.0 之前的源站集群不同，之前使用 MESH 互相连接，这不是一个好的架构。

如果您想构建一个具有单个proxy server和多个源服务器的源站集群：

```text
                                       +--------------------+
                               +-------+ SRS Origin Server  +
                               +       +--------------------+
                               +
+-----------------------+      +       +--------------------+
+ SRS Proxy(Deployment) +------+-------+ SRS Origin Server  +
+-----------------------+      +       +--------------------+
                               +
                               +       +--------------------+
                               +-------+ SRS Origin Server  +
                                       +--------------------+
```

> Note: 如果您仅希望支持许多流并且观众数量较少，单个proxy server架构也很有用。proxy server性能非常高，支持多个进程。

> Note: 如果您想使用多个proxy server，您可以简单地部署更多并将它们连接到同一个 Redis 服务器。这些proxy server将协同工作以支持大量流。
> 这种架构是可扩展的。

使用此架构，您可以支持大量流。若每路流也有大量观众，请用`PROXY_EDGE=on`开启这些proxy server的边缘模式：每个proxy server从源站只拉一次流，再分发给它所有的RTMP和HTTP-FLV观众。参考[Edge](./edge.md)。

```text
+------------------------+                          +--------------------+
+ SRS Proxy(PROXY_EDGE)  +--+               +-------+ SRS Origin Server  +
+------------------------+  +               +       +--------------------+
                            +               +
+------------------------+  +               +       +--------------------+
+ SRS Proxy(PROXY_EDGE)  +--+---(Redis)-----+-------+ SRS Origin Server  +
+------------------------+  +               +       +--------------------+
                            +               +
+------------------------+  +               +       +--------------------+
+ SRS Proxy(PROXY_EDGE)  +--+               +-------+ SRS Origin Server  +
+------------------------+                          +--------------------+
```

> Note: 使用此架构，您可以构建一个非常大的媒体系统，支持大量流和观众。这些proxy server共用Redis负载均衡器，所以对同一路流会选中同一个源站。

proxy按流的vhost、app和流名称选择源站，vhost的取法和SRS一样：

* **RTMP** — tcUrl或流名称的查询参数中的`vhost`或`domain`，没有时用tcUrl的主机名。
* **HTTP** — 比如HTTP-FLV、HLS、WHIP和WHEP：查询参数中的`vhost`或`domain`，没有时用Host头，去掉端口。
* **默认vhost** — IP地址，或者不带点的主机名比如`localhost`，是`__defaultVhost__`。

所以推流和播放必须使用同一个vhost。播放`http://example.com/live/livestream.flv`的是vhost为`example.com`的流，
而推流到`rtmp://192.168.1.10/live/livestream`的是`__defaultVhost__`的流：proxy可能为它们选中不同的源站，
播放器就拿不到流。

## Protocols

由于proxy server是一个新服务器，并非所有协议都已支持。目前支持的协议有：

- [x] RTMP：代理 RTMP 协议到 SRS 源服务器。
- [x] HTTP-FLV：代理 HTTP-FLV 协议到 SRS 源服务器。
- [x] HTTP-TS：代理 HTTP-TS 协议到 SRS 源服务器。
- [x] HLS：代理 HLS 协议到 SRS 源服务器。
- [x] WebRTC：代理 WebRTC(WHIP/WHEP) 协议到 SRS 源服务器。
- [x] SRT：代理 SRT 协议到 SRS 源服务器。
- [ ] MPEG-DASH：代理 MPEG-DASH 协议到 SRS 源服务器。
- [ ] RTSP：代理 RTSP 协议到 SRS 源服务器。

还有一些关键功能尚未支持：

- [x] 单节点proxy server，使用内存存储状态。
- [x] Redis：连接到 Redis 服务器以同步状态。
- [x] Edge：每路RTMP或HTTP-FLV流只回源拉一次，分发给它所有的观众，参考[Edge](./edge.md)。
- [ ] MESH：连接到其他proxy server以同步状态。
- [ ] HTTP-API：提供一个 HTTP API，收集所有源服务器的指标。
- [ ] Exporter：提供一个 Prometheus exporter，导出proxy server的指标。

对于一个媒体集群，媒体服务器只是整个系统的一部分。控制和管理面板对于维护这个复杂的系统也非常重要。

## Register

源服务器可以注册到proxy server，以便proxy server能够对后端服务器进行负载均衡。注册 API 是一个简单的 HTTP API：

```bash
curl -X POST http://127.0.0.1:12025/api/v1/srs/register \
     -H "Connection: Close" \
     -H "Content-Type: application/json" \
     -H "User-Agent: curl" \
     -d '{
          "device_id": "origin2",
          "ip": "10.78.122.184",
          "server": "vid-46p14mm",
          "service": "z2s3w865",
          "pid": "42583",
          "rtmp": ["19352"],
          "http": ["8082"],
          "https": ["8092"],
          "api": ["19853"],
          "srt": ["10082"],
          "rtc": ["udp://0.0.0.0:8001"]
        }'
#{"code":0,"pid":"53783"}
```

* `ip`: 必填，后端服务器的 IP。确保proxy server可以通过此 IP 访问后端服务器。
* `server`: 必填，后端服务器的服务器 ID。对于 SRS，它存储在文件中，可能不会改变。
* `service`: 必填，后端服务器的服务 ID。对于 SRS，每次重启都会改变。
* `pid`: 必填，后端服务器的进程 ID。用于识别进程是否重启。
* `rtmp`: 必填，后端服务器的 RTMP 监听端点。proxy server将通过此端口连接后端服务器以使用 RTMP 协议。
* `http`: 可选，后端服务器的 HTTP 监听端点。proxy server将通过此端口连接后端服务器以使用 HTTP-FLV 或 HTTP-TS 协议。
* `https`: 可选，后端服务器的 HTTPS 监听端点，SRS 开启 HTTPS 服务器时会上报。边缘在`PROXY_EDGE_PROTOCOL=flvs`时通过此端口拉取 HTTPS-FLV。
* `api`: 可选，后端服务器的 HTTP API 监听端点。proxy server将通过此端口连接后端服务器以使用 HTTP-API，例如 WHIP 和 WHEP。
* `srt`: 可选，后端服务器的 SRT 监听端点。proxy server将通过此端口连接后端服务器以使用 SRT 协议。
* `rtc`: 可选，后端服务器的 WebRTC 监听端点。proxy server将通过此端口连接后端服务器以使用 WebRTC 协议。
* `device_id`: 可选，后端服务器的设备 ID。用作后端服务器的标签。

监听端点的格式可以是 `port`，或者 `protocol://ip:port`，或者 `protocol://:port`，例如：

* `1935`: 监听 TCP 协议的 1935 端口，适用于任何 IP。
* `tcp://:1935`: 监听 TCP 协议的 1935 端口，适用于任何 IP。
* `tcp://0.0.0.0:1935`: 监听 TCP 协议的 1935 端口，适用于任何 IP。
* `tcp://192.168.3.10:1935`: 监听 TCP 协议的 1935 端口，适用于指定的 IP。

您还可以使用 SRS 5.0+ 作为后端服务器，它支持 `heartbeat` 功能，可以自动注册到proxy server。

此外，您可以编写一个 curl 脚本来注册后端服务器，或者使用一个专门的后端服务器管理服务。例如，如果您不想修改 nginx-rtmp 代码，
可以使用一个独立的程序将 nginx-rtmp 注册到proxy server。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/origin-cluster)


