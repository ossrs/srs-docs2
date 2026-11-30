---
title: HTTP-FLV 集群部署
sidebar_label: HTTP-FLV 集群部署
hide_title: false
hide_table_of_contents: false
---

# HTTP-FLV集群部署实例

本例在一台机器上部署HTTP-FLV边缘集群：一个SRS源站和两个边缘，每个边缘都是开启了`PROXY_EDGE=on`的Go proxy。推RTMP流到源站或者边缘后，可以从任何一个边缘播放RTMP或HTTP-FLV，延迟和RTMP一样，在0.8-1秒。

实际的服务器上，每个边缘部署在自己的机器上，使用同样的端口。

HTTP-FLV请参考[HTTP FLV](./flv.md)。边缘的工作方式请参考[Edge](./edge.md)。

**假设服务器的IP是：192.168.1.170**

## 第一步，编译proxy

用Go 1.25以上版本编译proxy，得到`bin/srs-proxy`：

```bash
git clone https://github.com/ossrs/srs.git
cd srs && make bin/srs-proxy
```

## 第二步，启动源站

启动一个SRS源站，RTMP端口为`1935`，HTTP-FLV端口为`8080`：

```bash
docker run --rm -it -p 1935:1935 -p 8080:8080 \
  --env SRS_RTMP_LISTEN=1935 --env SRS_HTTP_SERVER_ENABLED=on --env SRS_HTTP_SERVER_LISTEN=8080 \
  --env SRS_VHOST_HTTP_REMUX_ENABLED=on --env SRS_VHOST_HTTP_REMUX_GUESS_HAS_AV=off \
  ossrs/srs:8 ./objs/srs -e
```

> Note: `guess_has_av off`让边缘通过HTTP-FLV拉流时也有音频，即使观众在流推上来之前就触发了拉流。参考[FLV Upstream](./edge.md#flv-upstream)。

## 第三步，启动边缘

每个边缘都把源站作为默认后端来拉流。一台机器上的两个proxy需要使用各自的端口。

边缘1，RTMP端口为`19351`，HTTP-FLV端口为`8081`：

```bash
env PROXY_EDGE=on PROXY_RTMP_SERVER=19351 PROXY_HTTP_SERVER=8081 \
    PROXY_HTTP_API=11981 PROXY_WEBRTC_SERVER=18001 PROXY_SRT_SERVER=20081 PROXY_SYSTEM_API=12021 \
    PROXY_LOAD_BALANCER_TYPE=memory PROXY_DEFAULT_BACKEND_ENABLED=on \
    PROXY_DEFAULT_BACKEND_IP=127.0.0.1 PROXY_DEFAULT_BACKEND_RTMP=1935 PROXY_DEFAULT_BACKEND_HTTP=8080 \
    ./bin/srs-proxy
```

边缘2，RTMP端口为`19352`，HTTP-FLV端口为`8082`：

```bash
env PROXY_EDGE=on PROXY_RTMP_SERVER=19352 PROXY_HTTP_SERVER=8082 \
    PROXY_HTTP_API=11982 PROXY_WEBRTC_SERVER=18002 PROXY_SRT_SERVER=20082 PROXY_SYSTEM_API=12022 \
    PROXY_LOAD_BALANCER_TYPE=memory PROXY_DEFAULT_BACKEND_ENABLED=on \
    PROXY_DEFAULT_BACKEND_IP=127.0.0.1 PROXY_DEFAULT_BACKEND_RTMP=1935 PROXY_DEFAULT_BACKEND_HTTP=8080 \
    ./bin/srs-proxy
```

边缘通过RTMP拉流。若要拉源站的HTTP-FLV，加上`PROXY_EDGE_PROTOCOL=flv`。

> Note: 默认后端只是一个源站，没有故障切换。有多个源站时，请让它们通过心跳注册到proxy，参考[Origins](./edge.md#origins)。

## 第四步，启动推流编码器

使用FFmpeg推流：

```bash
for((;;)); do \
    ffmpeg -re -i ./trunk/doc/source.flv -c copy \
    -f flv rtmp://192.168.1.170/live/livestream; \
    sleep 1; \
done
```

或使用OBS推流：

```bash
Server: rtmp://192.168.1.170/live
StreamKey: livestream
```

SRS源站上的流：

* RTMP：`rtmp://192.168.1.170/live/livestream`
* HTTP FLV：`http://192.168.1.170:8080/live/livestream.flv`

边缘1上的流：

* RTMP：`rtmp://192.168.1.170:19351/live/livestream`
* HTTP FLV：`http://192.168.1.170:8081/live/livestream.flv`

边缘2上的流：

* RTMP：`rtmp://192.168.1.170:19352/live/livestream`
* HTTP FLV：`http://192.168.1.170:8082/live/livestream.flv`

## 第五步，观看RTMP流

* 源站RTMP流地址：`rtmp://192.168.1.170:1935/live/livestream`
* 边缘1 RTMP流地址：`rtmp://192.168.1.170:19351/live/livestream`
* 边缘2 RTMP流地址：`rtmp://192.168.1.170:19352/live/livestream`

使用ffplay或VLC播放。

## 第六步，观看HTTP FLV流

* 源站HTTP FLV流地址：`http://192.168.1.170:8080/live/livestream.flv`
* 边缘1 HTTP FLV流地址：`http://192.168.1.170:8081/live/livestream.flv`
* 边缘2 HTTP FLV流地址：`http://192.168.1.170:8082/live/livestream.flv`

使用ffplay或VLC播放，或者使用在线SRS播放器[srs-player](https://ossrs.net/players/srs_player.html)，输入FLV地址播放。

同一个边缘上一路流的RTMP和HTTP-FLV观众共享一个拉流，所以源站对每个边缘只有一个播放。

备注：请将所有实例的IP地址192.168.1.170都换成部署的服务器IP地址。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/sample-http-flv-cluster)
