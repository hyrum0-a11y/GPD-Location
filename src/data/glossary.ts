export type Topic = 'satellites' | 'towers';

/** A quality band for a reading, best first. */
export type Range = { label: 'Excellent' | 'Good' | 'Fair' | 'Poor'; text: string };

export type Term = {
  term: string;
  /** Other names the screens or other apps use for it. */
  aka?: string;
  what: string;
  read?: string;
  ranges?: Range[];
};

export const GLOSSARY: Record<Topic, { title: string; intro: string; terms: Term[] }> = {
  satellites: {
    title: 'Satellites',
    intro:
      'Your phone listens to navigation satellites from several countries at once. Each row on the Satellites screen is one signal from one satellite.',
    terms: [
      {
        term: 'System',
        aka: 'Constellation',
        what: 'Which satellite network the signal comes from: GPS (USA), GLO = GLONASS (Russia), GAL = Galileo (EU), BDS = BeiDou (China), QZS = QZSS (Japan), IRN = NavIC (India), SBA = SBAS correction satellites.',
        read: 'More systems means more satellites to choose from, which usually means a faster and more accurate fix.',
      },
      {
        term: 'ID',
        aka: 'SVID, PRN',
        what: "The satellite's number within its system. GPS 12 and Galileo 12 are different satellites.",
      },
      {
        term: 'Band',
        what: 'The radio frequency the signal was heard on. L1, E1, B1I/B1C and G1 are the main civilian signals. L5, E5a and B2a are newer, stronger signals.',
        read: 'If the same satellite shows on L1 and L5, your phone is dual-frequency. That helps it cancel out errors from the atmosphere and from reflections off buildings.',
      },
      {
        term: 'C/N0',
        aka: 'Signal strength, dB-Hz',
        what: 'How strong the signal is compared with background noise. This is the number to watch.',
        read: 'Open sky usually gives 35–45. Indoors or under trees it drops fast. 0 means the satellite is predicted to be there but not heard.',
        ranges: [
          { label: 'Excellent', text: '40 and up' },
          { label: 'Good', text: '30 to 40' },
          { label: 'Fair', text: '20 to 30, usable but noisy' },
          { label: 'Poor', text: 'under 20, rarely used in the fix' },
        ],
      },
      {
        term: 'Elev',
        aka: 'Elevation',
        what: 'How high the satellite is above the horizon. 0° is on the horizon, 90° is straight overhead.',
        read: 'Satellites below about 15° pass through more atmosphere and are often blocked by buildings, so they tend to be weaker.',
      },
      {
        term: 'Az',
        aka: 'Azimuth',
        what: 'The compass direction to the satellite. 0° is north, 90° east, 180° south, 270° west.',
      },
      {
        term: 'km',
        aka: 'Distance',
        what: 'How far away the satellite is, in thousands of km (20.4k = 20,400 km). It is worked out from the height of the satellite\'s orbit and how high it sits in your sky, so it is accurate to about 1–2%.',
        read: 'A satellite straight overhead is as far away as its orbit is high: about 20,200 km for GPS, 19,100 km for GLONASS, 23,200 km for Galileo, and 35,800 km for geostationary ones (some BeiDou, QZSS, NavIC and SBAS). Near the horizon it is about 25% farther. Radio takes about 67 ms to cover 20,000 km.',
      },
      {
        term: 'Used in fix',
        what: 'Whether the phone is using this satellite to calculate your position. Used satellites are bold in the list and filled dots on the sky plot.',
        read: 'Four satellites is the minimum for a 3D fix. 10 or more, spread across the sky, gives a solid fix.',
      },
      {
        term: 'Sky plot',
        what: 'A map of the sky looking up. The centre is straight overhead, the outer ring is the horizon, north is at the top and east is on the right. The middle rings are 60° and 30° elevation.',
        read: 'A good fix has used satellites spread all around the plot, not bunched on one side.',
      },
      {
        term: 'Used / seen',
        what: 'Under the sky plot: how many satellites of each system are used in the fix, out of how many are visible. Each satellite counts once even if it is heard on two bands.',
      },
      {
        term: 'Accuracy',
        what: 'The radius around the reported position where you most likely are. Android reports it at about 68% confidence.',
        ranges: [
          { label: 'Excellent', text: 'under 3 m' },
          { label: 'Good', text: '3 to 10 m' },
          { label: 'Fair', text: '10 to 30 m' },
          { label: 'Poor', text: 'over 30 m' },
        ],
      },
      {
        term: 'Time to first fix',
        aka: 'TTFF',
        what: 'How long the phone took to get its first position after the app started listening.',
        read: 'A few seconds is normal when the phone recently had a fix. A cold start, or a long time since the last fix, can take 30 seconds or more.',
      },
    ],
  },
  towers: {
    title: 'Cell towers',
    intro:
      'Each card is one cell: one antenna sector on a tower that your phone can hear. One tower usually has three sectors, so it can show up more than once.',
    terms: [
      {
        term: 'Serving / Neighbour',
        what: 'Serving is the cell your phone is connected to right now. Neighbours are other cells it can hear and might switch to.',
        read: 'Neighbours often report only PCI and signal, not their full ID. That is normal.',
      },
      {
        term: '5G NR, 4G LTE, 3G, 2G',
        what: 'The radio technology the cell uses. NR is 5G, LTE is 4G, WCDMA is 3G and GSM is 2G.',
      },
      {
        term: 'Signal history',
        what: "A line chart on each card of that cell's main signal number (dBm) over the last 10 minutes, recorded while the app is open. The latest reading is labelled at the right end; touch and drag across the chart to read any earlier point.",
        read: 'Dips show where reception drops as you move around. A gap in the line means the app was closed or the cell was not heard for a while. History starts fresh each time the app starts.',
      },
      {
        term: 'Signal bar',
        aka: 'Level 0–4',
        what: "Android's own 0 to 4 rating of the signal, the same one behind the bars in your status bar. Green is strong, amber is usable, red is weak.",
      },
      {
        term: 'RSRP',
        aka: 'dBm on LTE / 5G cards',
        what: 'How strong the cell\'s reference signal is where you are. This is the main "how good is my signal" number for 4G and 5G. It is negative, and closer to zero is better.',
        ranges: [
          { label: 'Excellent', text: '−80 dBm or higher' },
          { label: 'Good', text: '−80 to −90 dBm' },
          { label: 'Fair', text: '−90 to −100 dBm' },
          { label: 'Poor', text: 'below −100 dBm, drops likely below −110' },
        ],
      },
      {
        term: 'RSRQ',
        what: 'Signal quality: how clean the signal is once interference and network load are counted. You can have strong RSRP but poor RSRQ in a crowded area.',
        ranges: [
          { label: 'Excellent', text: '−10 dB or higher' },
          { label: 'Good', text: '−10 to −15 dB' },
          { label: 'Fair', text: '−15 to −20 dB' },
          { label: 'Poor', text: 'below −20 dB' },
        ],
      },
      {
        term: 'SNR / SINR',
        what: 'Signal compared with noise and interference, in dB. Higher is better, and it decides how fast data can go.',
        ranges: [
          { label: 'Excellent', text: '20 dB and up' },
          { label: 'Good', text: '13 to 20 dB' },
          { label: 'Fair', text: '0 to 13 dB' },
          { label: 'Poor', text: 'below 0 dB' },
        ],
      },
      {
        term: 'RSSI',
        what: 'Total received power on the channel, including noise. On 2G it is the main strength number. On LTE it is less useful than RSRP.',
        ranges: [
          { label: 'Excellent', text: '−70 dBm or higher' },
          { label: 'Good', text: '−70 to −85 dBm' },
          { label: 'Fair', text: '−85 to −100 dBm' },
          { label: 'Poor', text: 'below −100 dBm' },
        ],
      },
      {
        term: 'RSCP and Ec/No',
        what: 'The 3G versions of signal strength (RSCP, in dBm) and quality (Ec/No, in dB).',
        read: 'RSCP above −85 dBm is good and below −100 is poor. Ec/No above −10 dB is good and below −15 is poor.',
      },
      {
        term: 'CQI',
        what: 'Channel quality indicator, 0 to 15, that the phone reports to the tower. Higher lets the tower send data faster.',
      },
      {
        term: 'MCC-MNC',
        what: 'Mobile country code and network code. Together they name the carrier, for example 310-260 is T-Mobile US and 310-410 is AT&T.',
      },
      {
        term: 'TAC / LAC',
        what: 'Tracking area (4G/5G) or location area (2G/3G): a group of cells the network pages together when a call comes in.',
      },
      {
        term: 'Cell ID',
        what: 'The unique number of this cell within the carrier. With MCC, MNC and TAC it identifies the cell worldwide, so it can be looked up on cell maps such as OpenCelliD.',
      },
      {
        term: 'eNB / sector',
        what: 'For LTE, the cell ID split in two: the base station (eNodeB) number, and which antenna sector on it. Cells with the same eNB are on the same tower.',
      },
      {
        term: 'PCI / PSC',
        what: 'Physical cell ID (4G/5G) or scrambling code (3G): a short code that tells nearby cells apart on the air. It is reused far away, so it is not unique.',
      },
      {
        term: 'Channel',
        aka: 'EARFCN, NR-ARFCN, UARFCN, ARFCN',
        what: 'The exact frequency the cell transmits on, as a channel number. Each number maps to one frequency in one band.',
      },
      {
        term: 'Band',
        what: 'The frequency band, for example LTE band 2 (1900 MHz), 12 (700 MHz) or n41 (2.5 GHz). Low bands reach farther and go through walls. High bands are faster but shorter range.',
      },
      {
        term: 'Timing distance',
        aka: 'Timing advance',
        what: 'A rough distance to the serving tower, worked out from how early the network tells your phone to transmit. It is measured by the network, separately from the Tower location, so the two can disagree. It is usually shown only for the serving cell.',
        read: 'LTE steps are about 78 m and GSM steps about 550 m, so treat it as a rough figure. Reflections can make it read longer than the straight-line distance. A reading of 0 shows as "under 78 m, or not measured": many phones report 0 while idle, when the network has not measured it.',
      },
      {
        term: 'Tower location',
        what: 'Where the cell is, as distance and compass direction from you. Your phone only knows cell IDs, so the app looks each ID up in OpenCelliD, a free crowd-sourced database (add a token in Settings). The radar at the top shows the same towers around you. It turns with your phone like a compass, so the top is the way the phone points and the towers line up with the real world ("Facing 47°" is your heading from true north). N and the grey dotted line mark true north. The red dotted MN line points to magnetic north, where a compass needle points; the angle between them (declination) comes from the World Magnetic Model built into Android. Metal, magnets and phone cases can throw the compass off; moving the phone in a figure 8 recalibrates it.',
        read: 'Database positions are averaged from where people\'s phones heard the cell, so they are often a few hundred metres off and can sit between you and the real tower. The ± figure is how spread out those reports were. Cells with the same position are sectors on one tower.',
      },
      {
        term: 'Bandwidth',
        what: 'How wide the LTE channel is, from 1.4 to 20 MHz. Wider channels can carry more data.',
      },
    ],
  },
};
