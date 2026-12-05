import React from 'react';
import styles from './HomepageFeatures.module.css';
import Translate, {translate} from '@docusaurus/Translate';
import easyToUse from '../../static/img/easy-to-use-xs.png';
import foucsOn from '../../static/img/focus-on-xs.png';
import highEfficiency from '../../static/img/high-efficiency-xs.png';

const FeatureList = [
  {
    title: translate({id: 'homepage.easyToUseName'}),
    Image: easyToUse,
    description: <Translate id='homepage.easyToUse' />,
  },
  {
    title: translate({id: 'homepage.focusOnName'}),
    Image: foucsOn,
    description: <Translate id='homepage.focusOn' />,
  },
  {
    title: translate({id: 'homepage.highEfficiencyName'}),
    Image: highEfficiency,
    description: <Translate id='homepage.highEfficiency' />,
  },
];

function Feature({Image, title, description}) {
  return (
    <div className={styles.card}>
      <img src={Image} className={styles.image} alt="" />
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
    </div>
  );
}

export default function HomepageFeatures() {
  return (
    <div className={styles.grid}>
      {FeatureList.map((e) => (
        <Feature key={e.title} {...e} />
      ))}
    </div>
  );
}
