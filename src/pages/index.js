import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Translate, {translate} from '@docusaurus/Translate';
import styles from './index.module.css';
import HomepageFeatures from '../components/HomepageFeatures';
import HomepageArchitecture from '../components/HomepageArchitecture';

const protocols = ['RTMP', 'WebRTC', 'HLS', 'HTTP-FLV', 'SRT', 'MPEG-DASH', 'GB28181'];

// The same commands as the SRS README's Usage section.
function QuickStart() {
  return (
    <div className={styles.terminal}>
      <div className={styles.terminalBar}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.terminalTitle}>
          <Translate id="homepage.quickStart">Quick start</Translate>
        </span>
      </div>
      <pre className={styles.terminalBody}>
        <code>
          <span className={styles.comment}>
            # {translate({id: 'homepage.quickStart.run', message: 'Run SRS'})}
          </span>
          {'\n'}
          <span className={styles.prompt}>$ </span>
          {'docker run --rm -it -p 1935:1935 -p 1985:1985 -p 8080:8080 \\\n'}
          {'    -p 8000:8000/udp -p 10080:10080/udp ossrs/srs:6\n\n'}
          <span className={styles.comment}>
            # {translate({id: 'homepage.quickStart.publish', message: 'Publish a stream'})}
          </span>
          {'\n'}
          <span className={styles.prompt}>$ </span>
          {'ffmpeg -re -i ./doc/source.flv -c copy -f flv \\\n'}
          {'    rtmp://localhost/live/livestream\n\n'}
          <span className={styles.comment}>
            # {translate({id: 'homepage.quickStart.play', message: 'Play it in a browser'})}
          </span>
          {'\n'}
          {'http://localhost:8080/live/livestream.flv'}
        </code>
      </pre>
    </div>
  );
}

function HomepageHeader() {
  return (
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>SRS · Simple Realtime Server</p>
          <h1 className={styles.heroTitle}>
            <Translate id="homepage.tagline">A simple, high-efficiency, real-time media server</Translate>
          </h1>
          <p className={styles.heroDescription}>
            <Translate id="homepage.heroDescription">
              Publish over RTMP, SRT or WebRTC, and play anywhere over HLS, HTTP-FLV, WebRTC and more.
              Open source under the MIT license since 2013.
            </Translate>
          </p>
          <ul className={styles.chips} aria-label="Protocols">
            {protocols.map((p) => (
              <li key={p} className={styles.chip}>{p}</li>
            ))}
          </ul>
          <div className={styles.ctas}>
            <Link className="button button--primary button--lg" to="/docs/v7/doc/getting-started-ai">
              {translate({id: 'homepage.getStarted'})}
            </Link>
            <Link className="button button--secondary button--outline button--lg" href="https://github.com/ossrs/srs">
              <Translate id="homepage.viewOnGitHub">View on GitHub</Translate>
            </Link>
          </div>
        </div>
        <div className={styles.heroCode}>
          <QuickStart />
          <Link className={styles.moreLink} to="/docs/v6/doc/getting-started">
            <Translate id="homepage.quickStart.guide">Read the Docker guide</Translate> →
          </Link>
        </div>
      </div>
    </header>
  );
}

function Section({alt, title, description, children}) {
  return (
    <section className={alt ? `${styles.section} ${styles.sectionAlt}` : styles.section}>
      <div className={styles.sectionInner}>
        <div className={styles.sectionHeading}>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <Layout title={`SRS (Simple Realtime Server)`} description={translate({id: 'homepage.subTitle'})}>
      <HomepageHeader />
      <main>
        <Section
          alt
          title={translate({id: 'homepage.arch.title', message: 'How SRS works'})}
          description={translate({
            id: 'homepage.arch.description',
            message:
              'Encoders, browsers and apps connect to the SRS proxy, which routes each stream to the origin server that serves it.',
          })}
        >
          <div className={styles.diagramFrame}>
            <HomepageArchitecture />
          </div>
          <p className={styles.sectionLink}>
            <Link to="/docs/v7/doc/origin-cluster">
              <Translate id="homepage.arch.link">Learn about the origin cluster</Translate> →
            </Link>
          </p>
        </Section>
        <Section title={translate({id: 'homepage.why.title', message: 'Why SRS'})}>
          <HomepageFeatures />
        </Section>
        <Section
          alt
          title={translate({id: 'homepage.community.title', message: 'Open source, built by its community'})}
          description={translate({
            id: 'homepage.community.description',
            message:
              'SRS is developed in the open under the MIT license. Ask questions, report issues, and send pull requests.',
          })}
        >
          <div className={styles.communityLinks}>
            <Link className="button button--primary button--lg" href="https://github.com/ossrs/srs">
              GitHub
            </Link>
            <Link className="button button--secondary button--outline button--lg" href="https://discord.gg/yZ4BnPmHAd">
              Discord
            </Link>
            <Link className="button button--secondary button--outline button--lg" to="/how-to-file-pr">
              <Translate id="homepage.community.contribute">Contribute</Translate>
            </Link>
          </div>
        </Section>
      </main>
      <img width={0} height={0} alt="" src="https://ossrs.net/gif/v1/sls.gif?site=ossrs.io&path=/lts/index" />
    </Layout>
  );
}
