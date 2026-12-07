---
title: RTMP 源站集群
sidebar_label: RTMP 源站集群
hide_title: false
hide_table_of_contents: false
---

# RTMP源站集群部署实例

源站集群把大量推流分散到多个源站上，边缘为每路流服务大量观众。Go proxy两者都能做：它的负载均衡器为每路流选一个源站，开启`PROXY_EDGE=on`后，它为每路流只拉一次，再分发给所有观众。

本例在一台机器上运行两个源站和一个proxy。源站集群请参考[源站集群](./origin-cluster.md)；边缘请参考[Edge](./edge.md)。

**假设服务器的IP是：192.168.1.170**

## 第一步，编译proxy

用Go 1.25以上版本编译proxy，得到`bin/srs-proxy`：

```bash
git clone https://github.com/ossrs/srs.git
cd srs && make bin/srs-proxy
```

## 第二步，启动proxy

启动proxy作为源站集群和边缘，RTMP端口为`1935`：

```bash
env PROXY_EDGE=on PROXY_RTMP_SERVER=1935 PROXY_HTTP_SERVER=8080 \
    PROXY_SYSTEM_API=12025 PROXY_LOAD_BALANCER_TYPE=memory \
    ./bin/srs-proxy
```

> Note: 若要运行多个proxy，请使用Redis负载均衡器，参考[源站集群](./origin-cluster.md#config)。

## 第三步，启动源站A

源站A的RTMP端口为`19350`，它会注册到proxy的`12025`端口：

```bash
docker run --rm -it --net=host \
  --env SRS_RTMP_LISTEN=19350 --env SRS_HTTP_API_ENABLED=on --env SRS_HTTP_API_LISTEN=9090 \
  --env SRS_HEARTBEAT_ENABLED=on --env SRS_HEARTBEAT_INTERVAL=9 --env SRS_HEARTBEAT_DEVICE_ID=serverA \
  --env SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register --env SRS_HEARTBEAT_PORTS=on \
  ossrs/srs:8 ./objs/srs -e
```

## 第四步，启动源站B

源站B的RTMP端口为`19351`：

```bash
docker run --rm -it --net=host \
  --env SRS_RTMP_LISTEN=19351 --env SRS_HTTP_API_ENABLED=on --env SRS_HTTP_API_LISTEN=9091 \
  --env SRS_HEARTBEAT_ENABLED=on --env SRS_HEARTBEAT_INTERVAL=9 --env SRS_HEARTBEAT_DEVICE_ID=serverB \
  --env SRS_HEARTBEAT_URL=http://127.0.0.1:12025/api/v1/srs/register --env SRS_HEARTBEAT_PORTS=on \
  ossrs/srs:8 ./objs/srs -e
```

> Note: `--net=host`只在Linux下可用。每个源站在心跳中上报自己的IP，proxy必须能通过这个IP访问源站。

## 第五步，推流到proxy

通过proxy推流，proxy把每路流送到它选中的源站：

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

再推更多的流，比如`livestream2`和`livestream3`，它们会分散到两个源站上。

> Note: 请通过proxy推流，不要直接推到源站。proxy为每路流选源站，但不记录每个源站上有哪些流，所以直接推到源站的流可能找不到。

## 第六步，从proxy播放RTMP流

RTMP流地址为：`rtmp://192.168.1.170/live/livestream`，可以使用VLC或ffplay观看。

不管有多少观众，proxy对每路流只从它的源站拉一次。一个源站挂了时，编码器重新推流后，流会切换到另一个源站，观众保持连接，参考[Failover](./edge.md#failover)。

> Remark: 请将IP地址`192.168.1.170`换成你的服务器IP地址。

## 旧版源站集群

SRS仍然支持旧版源站集群，也就是vhost的`cluster`中的`origin_cluster`和`coworkers`，源站会把播放器重定向到有这路流的coworker。proxy不跟随这个RTMP重定向，所以请像上面这样使用proxy的负载均衡器，而不是coworkers。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/sample-origin-cluster)
