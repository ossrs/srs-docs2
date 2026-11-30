---
title: Reuse Port
sidebar_label: Reuse Port
hide_title: false
hide_table_of_contents: false
---

# Reuse Port

可以在不同场景下使用REUSE PORT，实现用一个端口对外服务。

## For Edge Server

SRS 8的边缘是Go proxy的一个模式，即开启`PROXY_EDGE=on`的`srs-proxy`，参考[Edge](./edge.md)。
SRS不再有边缘模式，所以在一个端口上启动两个SRS边缘服务器的配置`conf/edge.conf`和`conf/edge2.conf`已删除。

proxy没有使用SO_REUSEPORT侦听。作为Go程序，一个proxy已经可以使用机器的所有CPU。
要支持更多播放者，可以启动更多边缘proxy，每个proxy在自己的机器或端口上，前面使用SLB或DNS。
每个边缘proxy对一个流只回源拉流一次。

## For Origin Server

Origin也可以使用REUSE PORT，此时多个Origin进程之间是独立的，如果输出是HLS，那么这种方式完全没问题：

```
              +-----------------+
Client --->-- + Origin Servers  +------> Player
              +-----------------+
```

> Note: 如果需要支持输出RTMP或FLV等流协议，那么需要使用[OriginCluster](./sample-origin-cluster.md)。

启动第一个源站，侦听在`1935`和`8080`，输入RTMP流，输出HLS流：

```bash
./objs/srs -c conf/origin.hls.only1.conf
```

启动第二个源站，同样侦听在`1935`和`8080`，输入RTMP流，输出HLS流：

```bash
./objs/srs -c conf/origin.hls.only2.conf
```

推第一个流到服务器，会随机选择一个源站：

```bash
./objs/ffmpeg/bin/ffmpeg -re -i ./doc/source.flv -c copy -f flv rtmp://localhost/live/livestream1
```

推第二个流到服务器，会随机选择一个源站：

```bash
./objs/ffmpeg/bin/ffmpeg -re -i ./doc/source.flv -c copy -f flv rtmp://localhost/live/livestream2
```

> Note: 由于切片成HLS，所以只要流不同，这两个源站独立工作，是没有问题的。但是如果是输出FLV，可能就会出现找不到流的情况，这时就不能使用这种方式，需要使用[OriginCluster](./sample-origin-cluster.md)。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/reuse-port)


