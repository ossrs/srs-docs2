import React from 'react';
import Link from '@docusaurus/Link';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import {translate} from '@docusaurus/Translate';
import styles from './HomepageArchitecture.module.css';

// The typical ways to deploy SRS, drawn inline so their labels are translated and their colors
// follow the site's light/dark toggle rather than the operating system's color scheme.

const t = (id, message) => translate({id, message});

// Each diagram has its own arrow marker, because a tab that is hidden cannot lend its marker to
// the tab that is shown.
function Arrow({id}) {
  return (
    <defs>
      <marker
        id={id}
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
  );
}

function Box({className = styles.box, x, y, w, h, children}) {
  return (
    <g>
      <rect className={className} x={x} y={y} width={w} height={h} rx="8" />
      <text className={styles.mid} x={x + w / 2} y={y + h / 2 + 5}>
        {children}
      </text>
    </g>
  );
}

// A titled group of boxes, stacked from top to bottom.
function Group({x, w, title, items, className, top = 20}) {
  const step = 54;
  return (
    <g>
      <rect className={styles.group} x={x} y={top} width={w} height={46 + items.length * step} rx="12" />
      <text className={styles.row} x={x + 16} y={top + 24}>
        {title}
      </text>
      {items.map((item, i) => (
        <Box key={i} className={className} x={x + 16} y={top + 38 + i * step} w={w - 32} h={44}>
          {item}
        </Box>
      ))}
    </g>
  );
}

function Diagram({id, height, title, children}) {
  return (
    <svg className={styles.diagram} viewBox={`0 0 900 ${height}`} role="img" aria-label={title}>
      <Arrow id={id} />
      {children}
    </svg>
  );
}

function flow(id, d, both) {
  return {
    className: styles.flow,
    d,
    markerEnd: `url(#${id})`,
    markerStart: both ? `url(#${id})` : undefined,
  };
}

const encoders = () => t('homepage.arch.encoders', 'FFmpeg, OBS, encoders');
const players = () => t('homepage.arch.players', 'H5, VLC, ffplay players');
const apps = () => t('homepage.arch.apps', 'Browsers, iOS, Android');

function SingleServer({title}) {
  const id = 'srs-arch-single';
  return (
    <Diagram id={id} height={270} title={title}>
      <Group x={20} w={220} title={t('homepage.arch.publish', 'Publish')} items={[encoders(), apps()]} />
      <Group x={660} w={220} title={t('homepage.arch.play', 'Play')} items={[players(), apps()]} />

      <rect className={styles.srs} x="360" y="47" width="180" height="100" rx="10" />
      <text className={`${styles.mid} ${styles.title}`} x="450" y="92">
        {t('homepage.arch.originServer', 'SRS Origin')}
      </text>
      <text className={styles.sub} x="450" y="116">
        {t('homepage.arch.serverDescription', 'Every protocol')}
      </text>
      <Box x={330} y={208} w={240} h={46}>
        {t('homepage.arch.dvr', 'DVR, HLS and DASH files')}
      </Box>

      <path {...flow(id, 'M242 97 H358')} />
      <text className={styles.label} x="300" y="72" textAnchor="middle">RTMP, SRT,</text>
      <text className={styles.label} x="300" y="87" textAnchor="middle">WebRTC</text>
      <path {...flow(id, 'M542 97 H658')} />
      <text className={styles.label} x="600" y="72" textAnchor="middle">HLS, HTTP-FLV,</text>
      <text className={styles.label} x="600" y="87" textAnchor="middle">WebRTC, SRT</text>
      <path {...flow(id, 'M450 149 V206')} />
    </Diagram>
  );
}

// A titled group of boxes, side by side from left to right.
function Row({x, y, w, h = 92, title, items, className}) {
  const gap = 18;
  const bw = (w - 32 - gap * (items.length - 1)) / items.length;
  return (
    <g>
      <rect className={styles.group} x={x} y={y} width={w} height={h} rx="12" />
      <text className={styles.row} x={x + 16} y={y + 24}>
        {title}
      </text>
      {items.map((item, i) => (
        <Box key={i} className={className} x={x + 16 + i * (bw + gap)} y={y + 32} w={bw} h={44}>
          {item}
        </Box>
      ))}
    </g>
  );
}

// Top to bottom: the clients, the proxies, which share their routes in Redis, and the origins.
function OriginCluster({title}) {
  const id = 'srs-arch-origin';
  const origin = t('homepage.arch.originServer', 'SRS Origin');
  const proxy = t('homepage.arch.proxy', 'SRS Proxy');
  return (
    <Diagram id={id} height={408} title={title}>
      <Row
        x={20}
        y={20}
        w={860}
        title={t('homepage.arch.clients', 'Clients')}
        items={[encoders(), players(), apps()]}
      />
      <Row
        x={20}
        y={160}
        w={620}
        title={t('homepage.arch.proxies', 'SRS Proxy servers')}
        className={styles.proxy}
        items={[1, 2, 3].map((i) => `${proxy} ${i}`)}
      />
      <Row
        x={20}
        y={300}
        w={860}
        title={t('homepage.arch.origins', 'SRS Origin servers')}
        className={styles.srs}
        items={[1, 2, 3].map((i) => `${origin} ${i}`)}
      />

      <rect className={styles.box} x="690" y="184" width="190" height="44" rx="8" />
      <text className={styles.mid} x="785" y="211">
        {t('homepage.arch.redis', 'Redis, shared by proxies')}
      </text>
      <path className={styles.redisLink} d="M642 206 H688" />

      <path {...flow(id, 'M450 114 V158', true)} />
      <text className={styles.label} x="462" y="141">
        {t('homepage.arch.allProtocols', 'All protocols')}
      </text>
      <path {...flow(id, 'M230 254 V298', true)} />
      <text className={styles.label} x="242" y="281">
        {t('homepage.arch.forward', 'Forwards each stream')}
      </text>
      <path {...flow(id, 'M430 298 V254')} />
      <text className={styles.label} x="442" y="281">
        {t('homepage.arch.heartbeat', 'Register by heartbeat')}
      </text>
    </Diagram>
  );
}

// Edges may be chained: each level pulls from the level above, and the last serves the viewers.
function EdgeCluster({title}) {
  const id = 'srs-arch-edge';
  const proxy = t('homepage.arch.proxy', 'SRS Proxy');
  // The centers of the level-1 and level-2 edge boxes.
  const level1 = [117, 171];
  const level2 = [80, 134, 188];
  return (
    <Diagram id={id} height={266} title={title}>
      <Box x={20} y={20} w={180} h={46}>
        {encoders()}
      </Box>
      <rect className={styles.srs} x="20" y="104" width="180" height="60" rx="10" />
      <text className={`${styles.mid} ${styles.title}`} x="110" y="139">
        {t('homepage.arch.originServer', 'SRS Origin')}
      </text>

      <Group
        x={250}
        w={180}
        top={57}
        title={t('homepage.arch.edgeLevel1', 'Edge, level 1')}
        className={styles.proxy}
        items={level1.map(() => proxy)}
      />
      <Group
        x={480}
        w={180}
        title={t('homepage.arch.edgeLevel2', 'Edge, level 2')}
        className={styles.proxy}
        items={level2.map(() => proxy)}
      />

      <rect className={styles.box} x="720" y="58" width="160" height="152" rx="8" />
      <text className={`${styles.mid} ${styles.title}`} x="800" y="130">
        {t('homepage.arch.viewers', 'Viewers')}
      </text>
      <text className={styles.sub} x="800" y="154">RTMP, HTTP-FLV</text>

      <path {...flow(id, 'M110 68 V102')} />
      <text className={styles.label} x="122" y="90">
        {t('homepage.arch.publish', 'Publish')}
      </text>
      {level1.map((y) => (
        <path key={y} {...flow(id, `M202 134 C232 134 232 ${y} 264 ${y}`)} />
      ))}
      {[
        [level1[0], level2[0]],
        [level1[0], level2[1]],
        [level1[1], level2[2]],
      ].map(([from, to]) => (
        <path key={to} {...flow(id, `M416 ${from} C452 ${from} 456 ${to} 494 ${to}`)} />
      ))}
      {level2.map((y) => (
        <path key={y} {...flow(id, `M646 ${y} H718`)} />
      ))}
      <text className={styles.label} x="450" y="254" textAnchor="middle">
        {t('homepage.arch.pull', 'Each edge pulls a stream once from the level above')}
      </text>
    </Diagram>
  );
}

function Topology({Diagram: TopologyDiagram, title, text, link, linkText}) {
  return (
    <div>
      <div className={styles.frame}>
        <TopologyDiagram title={title} />
      </div>
      <p className={styles.caption}>{text}</p>
      <p className={styles.link}>
        <Link to={link}>{linkText} →</Link>
      </p>
    </div>
  );
}

export default function HomepageArchitecture() {
  const single = t('homepage.arch.single', 'Single server');
  const originCluster = t('homepage.arch.originCluster', 'Origin cluster');
  const edgeCluster = t('homepage.arch.edgeCluster', 'Edge cluster');

  return (
    <Tabs className={styles.tabs}>
      <TabItem value="single" label={single} default>
        <Topology
          Diagram={SingleServer}
          title={single}
          text={t(
            'homepage.arch.single.text',
            'One SRS server takes streams over RTMP, SRT or WebRTC and serves them over HLS, HTTP-FLV, WebRTC and more. It is the simplest setup, and it needs no proxy.',
          )}
          link="/docs/v7/doc/getting-started"
          linkText={t('homepage.arch.single.link', 'Run a single server')}
        />
      </TabItem>
      <TabItem value="origin-cluster" label={originCluster}>
        <Topology
          Diagram={OriginCluster}
          title={originCluster}
          text={t(
            'homepage.arch.originCluster.text',
            'When one server cannot carry all your streams, run several SRS Proxy servers in front of several origin servers. A proxy routes each stream to the origin that serves it, the proxies share their routes in Redis, and the origins register by heartbeat.',
          )}
          link="/docs/v7/doc/origin-cluster"
          linkText={t('homepage.arch.link', 'Learn about the origin cluster')}
        />
      </TabItem>
      <TabItem value="edge-cluster" label={edgeCluster}>
        <Topology
          Diagram={EdgeCluster}
          title={edgeCluster}
          text={t(
            'homepage.arch.edgeCluster.text',
            'When many viewers watch the same streams, run the SRS Proxy as edges near them, in one or more levels. Each edge pulls a stream once from the level above and serves all its viewers. Edges serve RTMP and HTTP-FLV for now.',
          )}
          link="/docs/v8/doc/edge"
          linkText={t('homepage.arch.edgeLink', 'Learn about the edge cluster')}
        />
      </TabItem>
    </Tabs>
  );
}
