import React from 'react';
import {translate} from '@docusaurus/Translate';
import styles from './HomepageArchitecture.module.css';

// The same architecture as the SRS repository's README (.github/assets/how-it-works.svg), drawn
// inline so its labels are translated and its colors follow the site's light/dark toggle rather
// than the operating system's color scheme.
export default function HomepageArchitecture() {
  const t = (id, message) => translate({id, message});
  const origin = t('homepage.arch.origin', 'Origin');
  const title = t('homepage.arch.title', 'How SRS works');
  const desc = t(
    'homepage.arch.description',
    'Encoders, browsers and apps connect to the SRS proxy, which routes each stream to the origin server that serves it.',
  );

  return (
    <div className={styles.scroller}>
      <svg
        className={styles.diagram}
        viewBox="0 0 900 440"
        role="img"
        aria-labelledby="srs-arch-title srs-arch-desc"
      >
        <title id="srs-arch-title">{title}</title>
        <desc id="srs-arch-desc">{desc}</desc>
        <defs>
          <marker
            id="srs-arch-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path className={styles.head} d="M0,0 L10,5 L0,10 z" />
          </marker>
        </defs>

        {/* WebRTC clients */}
        <rect className={styles.group} x="20" y="20" width="400" height="104" rx="12" />
        <text className={styles.row} x="36" y="44">
          {t('homepage.arch.webrtcClients', 'WebRTC clients')}
        </text>
        <rect className={styles.box} x="36" y="56" width="214" height="52" rx="8" />
        <text className={styles.mid} x="143" y="87">Chrome, Firefox, Edge, Safari</text>
        <rect className={styles.box} x="262" y="56" width="142" height="52" rx="8" />
        <text className={styles.mid} x="333" y="87">iOS, Android</text>

        {/* Live streaming clients */}
        <rect className={styles.group} x="440" y="20" width="420" height="104" rx="12" />
        <text className={styles.row} x="456" y="44">
          {t('homepage.arch.liveClients', 'Live streaming clients')}
        </text>
        <rect className={styles.box} x="456" y="56" width="192" height="52" rx="8" />
        <text className={styles.mid} x="552" y="87">
          {t('homepage.arch.encoders', 'FFmpeg, OBS, encoders')}
        </text>
        <rect className={styles.box} x="660" y="56" width="184" height="52" rx="8" />
        <text className={styles.mid} x="752" y="87">
          {t('homepage.arch.players', 'H5, VLC, ffplay players')}
        </text>

        {/* Proxy */}
        <rect className={styles.proxy} x="20" y="196" width="840" height="60" rx="10" />
        <text className={`${styles.mid} ${styles.title}`} x="440" y="221">
          {t('homepage.arch.proxy', 'SRS proxy')}
        </text>
        <text className={styles.sub} x="440" y="243">
          {t(
            'homepage.arch.proxyDescription',
            'Routes each stream to the origin that serves it; many proxies share routes over Redis',
          )}
        </text>

        {/* Origin servers */}
        <rect className={styles.group} x="20" y="318" width="460" height="102" rx="12" />
        <text className={styles.row} x="36" y="342">
          {t('homepage.arch.origins', 'SRS origin servers')}
        </text>
        {[36, 182, 328].map((x, i) => (
          <g key={x}>
            <rect className={styles.srs} x={x} y="354" width="134" height="50" rx="8" />
            <text className={styles.mid} x={x + 67} y="384">
              {origin} {i + 1}
            </text>
          </g>
        ))}

        {/* Storage */}
        <rect className={styles.box} x="560" y="318" width="300" height="46" rx="8" />
        <text className={styles.mid} x="710" y="346">
          {t('homepage.arch.storage', 'Cloud storage, HLS and DASH')}
        </text>
        <rect className={styles.box} x="560" y="374" width="300" height="46" rx="8" />
        <text className={styles.mid} x="710" y="402">
          {t('homepage.arch.vod', 'VoD system, DVR to FLV and MP4')}
        </text>

        {/* Clients and proxy */}
        <path
          className={styles.flow}
          d="M220 126 V194"
          markerStart="url(#srs-arch-arrow)"
          markerEnd="url(#srs-arch-arrow)"
        />
        <text className={styles.label} x="232" y="165">WebRTC</text>
        <path className={styles.flow} d="M552 110 V194" markerEnd="url(#srs-arch-arrow)" />
        <text className={styles.label} x="564" y="165">RTMP, SRT, WHIP</text>
        <path className={styles.flow} d="M752 196 V110" markerEnd="url(#srs-arch-arrow)" />
        <text className={styles.label} x="764" y="157">HLS, HTTP-FLV,</text>
        <text className={styles.label} x="764" y="173">RTMP, SRT</text>

        {/* Proxy and origins */}
        <path
          className={styles.flow}
          d="M170 258 V316"
          markerStart="url(#srs-arch-arrow)"
          markerEnd="url(#srs-arch-arrow)"
        />
        <text className={styles.label} x="182" y="292">
          {t('homepage.arch.forward', 'Forwards each stream')}
        </text>
        <path className={styles.flow} d="M380 316 V258" markerEnd="url(#srs-arch-arrow)" />
        <text className={styles.label} x="392" y="292">
          {t('homepage.arch.heartbeat', 'Register by heartbeat')}
        </text>

        {/* Origins write to storage */}
        <path className={styles.flow} d="M480 341 H558" markerEnd="url(#srs-arch-arrow)" />
        <path className={styles.flow} d="M480 397 H558" markerEnd="url(#srs-arch-arrow)" />

        {/* Players read from storage */}
        <path className={styles.flow} d="M860 397 H870 Q880 397 880 387 V341" />
        <path
          className={styles.flow}
          d="M860 341 H870 Q880 341 880 331 V92 Q880 82 870 82 H846"
          markerEnd="url(#srs-arch-arrow)"
        />
      </svg>
    </div>
  );
}
