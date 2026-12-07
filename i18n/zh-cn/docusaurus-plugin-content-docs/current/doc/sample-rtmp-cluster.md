---
title: RTMP 集群部署
sidebar_label: RTMP 集群部署
hide_title: false
hide_table_of_contents: false
---

# RTMP边缘集群部署实例

本例在一台机器上部署RTMP边缘集群：一个SRS源站，以及前面作为边缘的Go proxy。观众从边缘播放，边缘每路流只从源站拉一次。

边缘的工作方式，请参考[Edge](./edge.md)。

**假设服务器的IP是：192.168.1.170**

## 第一步，编译proxy

边缘就是开启了`PROXY_EDGE=on`的Go proxy。用Go 1.25以上版本编译，得到`bin/srs-proxy`：

```bash
git clone https://github.com/ossrs/srs.git
cd srs && make bin/srs-proxy
```

## 第二步，启动边缘

以边缘模式启动proxy，RTMP端口为`1935`：

```bash
env PROXY_EDGE=on PROXY_RTMP_SERVER=1935 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory \
    ./bin/srs-proxy
```

## 第三步，启动源站

启动一个SRS源站，RTMP端口为`19350`，它会注册到边缘的`12025`端口：

```bash
docker run --rm -it --net=host \
  --env SRS_RTMP_LISTEN=19350 --env SRS_HTTP_API_ENABLED=on --env SRS_HTTP_API_LISTEN=19850 \
  --env SRS_HEARTBEAT_ENABLED=on --env SRS_HEARTBEAT_INTERVAL=9 --env SRS_HEARTBEAT_DEVICE_ID=origin \
  --env SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register --env SRS_HEARTBEAT_PORTS=on \
  ossrs/srs:8 ./objs/srs -e
```

> Note: `--net=host`只在Linux下可用。源站在心跳中上报自己的IP，边缘必须能通过这个IP访问源站。

## 第四步，推流

使用FFmpeg推流到源站：

```bash
for((;;)); do \
    ffmpeg -re -i ./trunk/doc/source.flv -c copy \
    -f flv rtmp://192.168.1.170:19350/live/livestream; \
    sleep 1; \
done
```

或使用OBS推流：

```bash
Server: rtmp://192.168.1.170:19350/live
StreamKey: livestream
```

> Note: 也可以推流到边缘，`rtmp://192.168.1.170/live/livestream`，边缘会把流送到源站。

## 第五步，观看RTMP流

* 源站RTMP流地址：`rtmp://192.168.1.170:19350/live/livestream`
* 边缘RTMP流地址：`rtmp://192.168.1.170/live/livestream`

使用ffplay或VLC播放。在边缘打开多个播放器，源站仍然只有一个播放，也就是边缘的拉流：

```bash
curl -s http://192.168.1.170:19850/api/v1/clients
```

备注：请将所有实例的IP地址192.168.1.170都换成部署的服务器IP地址。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/sample-rtmp-cluster)
