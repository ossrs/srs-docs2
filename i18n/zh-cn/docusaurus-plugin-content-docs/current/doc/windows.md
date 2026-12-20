---
title: Windows
sidebar_label: Windows
hide_title: false
hide_table_of_contents: false
---

# SRS for Windows

SRS 8.0原生支持Windows：`srs.exe`使用MSVC编译，支持Windows x64，是一个控制台程序，和Linux、macOS一样使用State Threads协程。

需要x64的Windows 10 1809或Windows Server 2019，或更新的版本。不支持32位Windows、ARM版Windows、Cygwin和MinGW。

> Note: SRS 5.0.89到7.0.59使用Cygwin64在Windows上编译，由于维护成本太高，在7.0.60删除了。SRS 8.0编译不需要Cygwin。
> 另外，也可以用WSL(Windows Subsystem for Linux)运行Linux版本。

## Download

从8.0开始，每个版本都提供Windows的压缩包`SRS-Windows-x86_64-<version>.zip`，在[Releases](https://github.com/ossrs/srs/releases)页面下载，包括：

* `objs\srs.exe`：服务器程序。所有的库都是静态链接，不依赖DLL。
* `conf\`：配置文件，以及HTTPS使用的`server.key`和`server.crt`。
* `objs\nginx\html\`：HTTP根目录，包括播放器和控制台。

解压后，在解压的目录中运行SRS，这样配置文件中的默认路径才是对的：

```bash
cd SRS-Windows-x86_64-<version>
objs\srs.exe -c conf\console.conf
```

如果要在后台运行，双击`objs\srs.exe`，或者不带参数启动。它会加载相对于程序的`../conf/srs.conf`，并使用解压的目录作为工作目录，
这样配置中的`./objs/...`路径就是对的。如果指定了命令行参数，则使用调用者的工作目录，除非配置了`work_dir`。

如果使用WebRTC，启动前需要将CANDIDATE设置为客户端能访问到的SRS的IP，比如在PowerShell中：

```bash
$env:CANDIDATE="192.168.1.10"
objs\srs.exe -c conf\console.conf
```

然后就可以和Linux一样推流和播放，参考[Getting Started](./getting-started.md)：RTMP端口是1935，HTTP-FLV和HLS是8080，HTTP API是1985，
WebRTC是UDP 8000，SRT是UDP 10080，RTSP是8554。第一次启动时，Windows防火墙可能会弹窗询问`srs.exe`，请允许客户端所在的网络。

## Build

Windows使用CMake编译，即`trunk/cmake/windows/CMakeLists.txt`，它和`./configure`使用相同的源文件列表（`trunk/auto/module_files.sh`）。依赖的库来自：

* vcpkg，版本固定在`trunk/vcpkg.json`：OpenSSL 3、libsrtp、libsrt、Opus和googletest。
* MSYS2，使用MSVC工具链编译自带的FFmpeg（`trunk/3rdparty/ffmpeg-4-fit`），用于WebRTC的AAC和Opus转码。
* 自带的State Threads，使用GNU make编译。

安装工具：

* Visual Studio 2022或它的Build Tools，选择"Desktop development with C++"，会带上MSVC x64、CMake、Ninja和vcpkg。
* Git for Windows，使用其中的Git Bash。
* Git Bash中的GNU make，比如`choco install make`。
* MSYS2，安装在`C:\msys64`，然后在MSYS2的终端中执行：`pacman -S make nasm pkgconf diffutils`。

打开带有MSVC x64环境的Git Bash：先打开"x64 Native Tools Command Prompt for VS 2022"，它会运行`vcvars64.bat`，然后在里面用
`"C:\Program Files\Git\bin\bash.exe"`启动Git Bash，不要直接用`bash`，因为可能会启动WSL。接着在SRS代码目录中，使用
`skills/srs-develop/scripts/srs-windows-runner.sh`编译，CI和发布也是用的这个脚本：

```bash
git clone -b develop https://github.com/ossrs/srs.git
cd srs
bash skills/srs-develop/scripts/srs-windows-runner.sh build
```

`build`会编译依赖的库，并对每个库做简单的链接检查，然后编译`trunk/objs/windows/srs.exe`，并启动一次，检查RTMP、HTTP和HTTP API是否有响应。
第一次编译vcpkg和FFmpeg需要一些时间，后续只会编译有变更的部分。日志在`trunk/objs/windows-*.log`。

其他的步骤：

* `package [version]`：编译发布用的`srs.exe`，并打包成`trunk/objs/windows/package/SRS-Windows-x86_64-<version>.zip`，和正式发布一样。
* `utest`：编译并运行`trunk/objs/windows/srs_utest.exe`。
* `integ [pattern]`：对`srs.exe`运行`cmd/integ`黑盒测试，需要`PATH`中有Go和FFmpeg。

测试的步骤编译的`srs.exe`，会开启utest和RTC模拟器，和Linux的测试编译一样。请在`trunk`目录中运行服务器，这样配置文件中的路径才是对的：

```bash
cd trunk
./objs/windows/srs.exe -c conf/console.conf
```

### Visual Studio

如果要在Visual Studio中编译、运行和调试SRS，请使用`vs`步骤生成工程，它会先运行`deps`：

```bash
bash skills/srs-develop/scripts/srs-windows-runner.sh vs
```

CMake会将工程写入`trunk\objs\windows-vs`，其中包含本机的路径。使用代码仓库中的解决方案`.vs\srs.slnx`打开这些工程，需要Visual Studio 2022 17.13或更新的版本；
运行`vs`步骤之前，工程会显示为未加载。在Visual Studio中打开后：

* `srs`是启动项目；如果不是，请在Solution Explorer中右键`srs`，选择Set as Startup Project。
* 使用`Debug`配置编译解决方案，输出到`trunk\objs\windows-vs\Debug`。
* 按F5调试`srs.exe -c conf/console.conf`，工作目录是`trunk`。如果要调试utest，请将`srs_utest`设置为启动项目，并在Debugging属性中设置`--gtest_filter`。
* 如果要调试State Threads的协程切换，这部分是汇编代码，请用File > Open > File打开`trunk\3rdparty\st-srs\md_win64.asm`，
  在`_st_md_cxt_save`或`_st_md_cxt_restore`设置断点。断点停下后，F10单步执行一条指令，Debug > Windows > Registers可以查看寄存器。

CMake文件有变更时，解决方案会自动重新配置CMake。如果ST或FFmpeg的代码有变更，请重新运行`vs`步骤。

## Run

`srs.exe`是控制台程序，可以在前台或后台运行。

* 如果配置了`daemon on`，比如`conf/srs.conf`，SRS会启动一个没有控制台窗口的后台进程。服务器初始化完成后，启动程序就会退出；如果启动失败，会返回错误。
  设置`daemon off`或`SRS_DAEMON=off`，则在前台运行。配置文件中没有`daemon`时默认是后台运行，而`-e`默认是前台运行，和Linux一样。
* 没有Windows服务，也没有安装包；如果要作为服务运行，请使用服务包装工具。
* 日志输出到控制台，或者`srs_log_file`指定的文件，和Linux一样。
* 配置中的路径请使用`/`，比如`./objs/nginx/html`；以`/`开头的路径，比如`/tmp/srs`，是在当前的盘符，比如`C:\tmp\srs`。
* 对于`ingest`、`transcode`和`exec`，`ffmpeg`是FFmpeg程序的路径，有没有`.exe`都可以；`/dev/null`对应Windows的`NUL`。
* 所有功能侦听的端口和配置，都和Linux一样，参考[Features](#features)。

## Control

Windows没有信号，所以SRS使用控制台事件和HTTP RAW API代替：

| Linux | Windows | 操作 |
|---|---|---|
| `SIGINT` | Ctrl+C | 快速退出。 |
| `SIGTERM` | Ctrl+Break、关闭控制台、系统关机 | 快速退出；如果配置了`force_grace_quit on`则优雅退出。 |
| `SIGQUIT` | 无 | 使用Ctrl+Break，并配置`force_grace_quit on`。 |
| `SIGHUP` | `rpc=reload` | 重新加载配置。 |
| `SIGUSR1` | `rpc=reopen-log` | 重新打开日志文件。 |

工具或者监控程序要停止某个`srs.exe`，可以向SRS所在的进程组发送Ctrl+Break；而Ctrl+C会发送给整个控制台。

后台进程没有控制台，所以收不到Ctrl+C和Ctrl+Break。要停止后台进程，请在解压的目录中，用PowerShell执行
`Stop-Process -Id (Get-Content .\objs\srs.pid)`，会立即停止。如果修改过`pid`配置，请使用配置的路径。

RAW API需要配置`http_api.raw_api.enabled on`；`rpc=reload`还需要配置`allow_reload on`，而`rpc=reopen-log`不需要，因为它不会改变配置：

```bash
curl http://127.0.0.1:1985/api/v1/raw?rpc=reload
curl http://127.0.0.1:1985/api/v1/raw?rpc=reopen-log
```

日志切割和Linux一样：在SRS写日志时重命名日志文件，然后调用`rpc=reopen-log`，SRS就会用原来的文件名写新的文件。参考[Log Rotate](./log-rotate.md)。

## Features

下面的功能可以在Windows上运行，并且和Linux通过相同的黑盒测试（`cmd/integ`），除了[Skip List](#skip-list)中的用例：

* RTMP、RTMPS和Enhanced RTMP；HTTP-FLV、HTTP-TS，以及HTTP AAC和MP3流；HTTPS。
* HLS（TS和fMP4，支持加密）和DASH。
* WebRTC（WHIP和WHEP），支持NACK、RTX和TWCC，以及RTMP和WebRTC互相转换，支持AAC和Opus转码。
* SRT推流和播放，以及SRT转RTMP、HTTP-FLV、HLS、DASH和WebRTC。
* RTSP播放，以及TCP的GB28181。
* DVR录制为FLV和MP4，静态文件，以及FLV、MP4和HLS点播。
* HTTP API、HTTP回调、Prometheus Exporter、安全规则。
* Edge、Origin Cluster、Forward和心跳。
* 使用FFmpeg的Ingest、Transcode和Exec，作为子进程运行，随着SRS退出而结束。
* UTF-8文件名，比如中文文件名。

## Skip List

有些黑盒测试用例不在Windows上运行，具体原因在`cmd/integ/internal/check/skips.go`中。它们都是因为Windows没有对应的信号，而相同的操作在Windows上由其他用例覆盖：

| 用例 | 原因 | Windows上由哪个用例覆盖 |
|---|---|---|
| `TestTimer_Signal_Quit/QuitGraceful`、`TestTimer_Signal_Quit/TermDuringGracefulQuit` | 没有`SIGQUIT`。 | `ForceGraceQuit`：使用Ctrl+Break，并配置`force_grace_quit on`。 |
| `TestTimer_Signal_LogFile/Usr1*`、`TestTimer_Signal_Console/*` | 没有`SIGUSR1`。 | `Signal_LogFile`的RAW API用例：`rpc=reopen-log`。 |
| `TestTimer_Reload_Sighup/*` | 没有`SIGHUP`。 | `TestTimer_Reload_RawApi`：`rpc=reload`。 |

读取Linux的`/proc`统计数据的用例，在Windows和macOS上会自己检查并跳过，不在这个列表中。

## Limits

* **定时器精度**：睡眠和超时的精度是毫秒，但使用的是Windows系统定时器，每15.6毫秒触发一次，所以很短的等待，比如1毫秒的睡眠，最多会需要一个触发周期。
  这会增加SRT的延迟，因为它的事件循环在轮询之间会睡眠，也会影响很短的超时。
* **事件机制**：State Threads在Windows上使用`WSAPoll`，而不是IOCP，每次轮询会扫描所有的socket，所以支持的连接数比Linux的epoll少。
  黑盒测试在Windows上使用`-integ.limit-scale 4`，也就是时间限制是Linux的4倍，CI也是这样。没有对Windows做过性能优化和测试。
* **统计数据**：没有Linux从`/proc`读取的系统统计数据，在HTTP API和Exporter中，CPU使用率、内存、磁盘、网络、SNMP和负载是0或者not ok。
  进程的时间和内存峰值（`/api/v1/rusages`），以及运行时长是有的。
* **重新加载配置**：`inotify_auto_reload`不起作用，请使用`rpc=reload`。
* **端口**：不支持`SO_REUSEPORT`，所以`rtc_server.reuseport`始终是1。第二个SRS不能侦听已经被占用的端口。
* **连接被拒绝**：连接到拒绝连接的远程主机，比如源站或回调服务器没有启动，大约2秒后才会失败，因为Windows会重发SYN；如果是本机回环地址，则会立即失败。
* **文件名**：UTF-8文件名需要Windows 10 1903或更新的版本；在1809上只支持ASCII文件名。
* **时区**：`TZ`变量使用Windows CRT的格式，即三个字母的名称加上偏移，比如`TZ=CST-8`，而不是`Asia/Shanghai`这样的时区名称。没有设置`TZ`时，SRS使用Windows的时区。
* **OpenSSL 3**：使用vcpkg的OpenSSL 3。`dtls_version dtls1.0`可以工作，但对方也必须允许DTLS 1.0。配置`rtc_server.ecdsa off`时，DTLS证书是RSA 2048。
* **网络接口**：SRS使用`GetAdaptersAddresses`获取IP列表，用于WebRTC的Candidate和统计数据，使用的是网卡名称，比如`Ethernet`或`Wi-Fi`。
* **不支持的功能**：Windows服务、安装包、IOCP、gperftools、Sanitizer、Valgrind和Backtrace。不支持ARM版Windows和32位Windows。

![](https://ossrs.net/gif/v1/sls.gif?site=ossrs.net&path=/lts/doc/zh/v7/windows)

