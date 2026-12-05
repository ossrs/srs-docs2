---
title: HLS 集群部署
sidebar_label: HLS 集群部署
hide_title: false
hide_table_of_contents: false
---

# HLS 边缘集群部署实例

本例创建分发HLS的边缘集群，就像CDN一样分发HLS文件：SRS源站生成HLS文件，NGINX边缘缓存并分发这些文件。

SRS的[Edge](./edge.md)，也就是开启了`PROXY_EDGE=on`的Go proxy，不缓存HLS：它把HLS请求转发给源站。所以HLS的边缘是NGINX这样的HTTP缓存。

**假设服务器的IP是：192.168.1.170**

## 第一步，启动SRS源站，生成HLS切片文件

详细参考[HLS分发](./hls.md)。

启动开启HLS的SRS，由它的HTTP服务器在`8080`端口提供HLS：

```bash
docker run --rm -it -p 1935:1935 -p 8080:8080 \
  --env SRS_RTMP_LISTEN=1935 --env SRS_HTTP_SERVER_ENABLED=on --env SRS_HTTP_SERVER_LISTEN=8080 \
  --env SRS_VHOST_HLS_ENABLED=on --env SRS_VHOST_HLS_HLS_CTX=off --env SRS_VHOST_HLS_HLS_TS_CTX=off \
  ossrs/srs:8 ./objs/srs -e
```

> Note: `hls_ctx off`和`hls_ts_ctx off`让m3u8和切片的地址不带每个播放器的查询参数，所以NGINX为所有播放器只缓存一份。

## 第二步，编写NGINX边缘配置文件，分发HLS文件

详细参考[Nginx for HLS](./nginx-for-hls.md)。

将以下内容保存为文件，譬如`conf/hls.edge.conf`，服务器启动时指定该配置文件(SRS仓库的`trunk/conf`文件夹有该文件)。

```bash
# conf/hls.edge.conf
worker_processes  3;
events {
    worker_connections  10240;
}

http {
    # For Proxy Cache.
    proxy_cache_path  /tmp/nginx-cache levels=1:2 keys_zone=srs_cache:8m max_size=1000m inactive=600m;
    proxy_temp_path /tmp/nginx-cache/tmp; 

    server {
        listen       8081;
        # For Proxy Cache.
        proxy_cache_valid  404      10s;
        proxy_cache_lock on;
        proxy_cache_lock_age 300s;
        proxy_cache_lock_timeout 300s;
        proxy_cache_min_uses 1;

        location ~ /.+/.*\.(m3u8)$ {
            proxy_pass http://127.0.0.1:8080$request_uri;
            # For Proxy Cache.
            proxy_cache srs_cache;
            proxy_cache_key $scheme$proxy_host$uri$args;
            proxy_cache_valid  200 302  10s;
        }
        location ~ /.+/.*\.(ts)$ {
            proxy_pass http://127.0.0.1:8080$request_uri;
            # For Proxy Cache.
            proxy_cache srs_cache;
            proxy_cache_key $scheme$proxy_host$uri;
            proxy_cache_valid  200 302  60m;
        }
    }
}
```

## 第三步，启动NGINX边缘

```bash
nginx -c $(pwd)/conf/hls.edge.conf
```

> Note: 请参考[NGINX](https://nginx.org/)的说明下载和安装，只要是NGINX就可以，没有特别的要求。

## 第四步，启动推流编码器，推流到SRS，生成HLS文件

使用FFMPEG命令推流：

```bash
for((;;)); do \
    ffmpeg -re -i ./doc/source.flv \
    -c copy -f flv rtmp://192.168.1.170/live/livestream; \
    sleep 1; \
done
```

或使用OBS推流：

```bash
Server: rtmp://192.168.1.170/live
StreamKey: livestream
```

## 第五步，观看HLS流

SRS源站的HLS流: `http://192.168.1.170:8080/live/livestream.m3u8`

NGINX边缘的HLS流: `http://192.168.1.170:8081/live/livestream.m3u8`

备注：请将所有实例的IP地址192.168.1.170都换成部署的服务器IP地址。

## 第六步，压测和添加更多的边缘NGINX

可以使用[srs-bench](https://github.com/ossrs/srs-bench#usage)，模拟很多客户端，播放HLS流：

```bash
docker run --rm -it --network=host --name sb ossrs/srs:sb \
  ./objs/sb_hls_load -c 100 -r http://192.168.1.170:8081/live/livestream.m3u8
```

可以多找几台服务器，用同样的配置文件启动NGINX，就成了一个边缘集群了。

Winlin 2014.3

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/sample-hls-cluster)


