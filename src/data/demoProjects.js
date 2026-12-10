/**
 * Clearly labelled demo content for interface development.
 *
 * These records are NOT on-chain projects and must never be presented as real
 * blockchain data. Every surface that renders them shows a "Demo" or "Sample"
 * label, and links stay inside the preview experience.
 */

export const DEMO_DATA_NOTICE =
  'Sample data for interface preview — not on-chain records.'

// Respect the Vite base path so the same build works at a domain root and
// under a subpath (e.g. GitHub Pages project sites).
const BASE = import.meta.env.BASE_URL || '/'

export const demoProjects = [
  {
    id: 'community-borehole-restoration',
    name: 'Community Borehole Restoration',
    community: 'Kisumu Water Trust',
    location: 'Kisumu County, Kenya',
    category: 'Water & boreholes',
    image: `${BASE}demo/borehole.jpg`,
    imageAlt:
      'Children standing beside a restored community hand-pump borehole in a rural village',
    summary:
      'Restore the main borehole pump, replace worn seals and bring clean water back to 1,200 residents.',
    description:
      'The community borehole has served three neighbourhoods for more than a decade, but the pump has failed repeatedly through the dry season. This project replaces the pump assembly, reseals the borehole head and installs a solar-powered backup so water keeps flowing when grid power is interrupted.',
    target: 12000,
    raised: 8640,
    contributors: 148,
    deadline: '2027-01-31',
    createdAt: '2026-11-24',
    status: 'funding',
    featured: true,
    contractor: 'Kisumu Community Works Ltd.',
    verification: [
      'Pump pressure tested for 72 continuous hours',
      'Water quality sample approved by the county lab',
      'Community water committee signs off on the handover',
    ],
  },
  {
    id: 'solar-streetlight-installation',
    name: 'Solar Streetlight Installation',
    community: 'Ibadan Neighbourhood Assembly',
    location: 'Ibadan, Nigeria',
    category: 'Energy & electrical',
    image: `${BASE}demo/solar-streetlight.jpg`,
    imageAlt:
      'A solar-powered streetlight with a photovoltaic panel against a clear blue sky',
    summary:
      'Install 24 solar streetlights along the market road, improving safety for traders and evening commuters.',
    description:
      'The market road goes dark after sunset, making the walk to transport stands unsafe. Twenty-four solar streetlights will be mounted along the busiest 1.8 km stretch, with theft-resistant batteries and a three-year maintenance agreement held by the neighbourhood assembly.',
    target: 18000,
    raised: 18000,
    contributors: 213,
    deadline: '2027-01-18',
    createdAt: '2026-11-12',
    status: 'verification',
    featured: false,
    contractor: 'Lagos Solar Infrastructure',
    verification: [
      'All 24 light points installed and photographed at night',
      'Battery backup verified for three consecutive evenings',
      'Assembly safety committee confirms the final light map',
    ],
  },
  {
    id: 'community-water-pipeline-repair',
    name: 'Community Water Pipeline Repair',
    community: 'Msambweni Community Coalition',
    location: 'Kwale County, Kenya',
    category: 'Water & boreholes',
    image: `${BASE}demo/water-pipeline.jpg`,
    imageAlt:
      'New blue water pipes and valves laid in a fresh trench during a pipeline repair',
    summary:
      'Replace a burst main and two failing valves that have cut supply to four villages.',
    description:
      'A burst section of the main pipeline has left four villages relying on water trucking. The repair replaces 600 metres of pipe, two pressure valves and the concrete anchor points that failed during the last rainy season. The contractor will restore the road surface before handover.',
    target: 25000,
    raised: 11500,
    contributors: 96,
    deadline: '2027-02-28',
    createdAt: '2026-12-02',
    status: 'funding',
    featured: false,
    contractor: 'Coastal Water Works',
    verification: [
      'Pressure test across the full replacement section',
      'All four villages confirm uninterrupted supply for 14 days',
      'Road surface restored and inspected by the county engineer',
    ],
  },
  {
    id: 'rural-health-centre-electricity',
    name: 'Rural Health Centre Electricity Restoration',
    community: 'Ntcheu Health Alliance',
    location: 'Ntcheu District, Malawi',
    category: 'Public facilities',
    image: `${BASE}demo/health-centre.jpg`,
    imageAlt:
      'Solar panel canopy beside a community building in a rural village',
    summary:
      'Restore reliable lighting, refrigeration and solar backup for a clinic serving 8,000 people.',
    description:
      'The clinic lost grid power after a transformer failure, forcing staff to use phone torches during night deliveries. This project restored the electrical panel, installed a solar array with battery storage and rewired the maternity and vaccine cold-chain rooms.',
    target: 15000,
    raised: 15000,
    contributors: 187,
    deadline: '2026-12-05',
    createdAt: '2026-10-08',
    status: 'completed',
    featured: false,
    contractor: 'Malawi Rural Power',
    verification: [
      'Maternity and cold-chain circuits tested under load',
      'Solar backup sustained the clinic for 48 hours off-grid',
      'District health office signed the completion certificate',
    ],
  },
]

export const featuredProject =
  demoProjects.find((project) => project.featured) || demoProjects[0]

export const demoStats = {
  totalProjects: demoProjects.length,
  totalContributed: demoProjects.reduce(
    (total, project) => total + project.raised,
    0,
  ),
  activeFunding: demoProjects.filter(
    (project) => project.status === 'funding',
  ).length,
  awaitingVerification: demoProjects.filter(
    (project) => project.status === 'verification',
  ).length,
  completed: demoProjects.filter((project) => project.status === 'completed')
    .length,
  totalTarget: demoProjects.reduce((total, project) => total + project.target, 0),
}

export const demoContributions = [
  {
    id: 'contribution-1',
    projectId: 'community-borehole-restoration',
    projectName: 'Community Borehole Restoration',
    amount: 250,
    date: '2026-12-07',
    status: 'In escrow',
  },
  {
    id: 'contribution-2',
    projectId: 'solar-streetlight-installation',
    projectName: 'Solar Streetlight Installation',
    amount: 500,
    date: '2026-11-28',
    status: 'Awaiting release',
  },
  {
    id: 'contribution-3',
    projectId: 'community-water-pipeline-repair',
    projectName: 'Community Water Pipeline Repair',
    amount: 150,
    date: '2026-12-04',
    status: 'In escrow',
  },
]

export const demoActivity = [
  {
    id: 'activity-1',
    type: 'contribution',
    actor: 'Amina K.',
    text: 'contributed 250 tUSD8 to Community Borehole Restoration',
    time: '18 min ago',
  },
  {
    id: 'activity-2',
    type: 'evidence',
    actor: 'Ibadan review group',
    text: 'uploaded night-time evidence for Solar Streetlight Installation',
    time: '1 hr ago',
  },
  {
    id: 'activity-3',
    type: 'completed',
    actor: 'Ntcheu Health Alliance',
    text: 'marked Rural Health Centre Electricity Restoration as completed',
    time: '3 hrs ago',
  },
  {
    id: 'activity-4',
    type: 'published',
    actor: 'Msambweni Community Coalition',
    text: 'published Community Water Pipeline Repair',
    time: 'Yesterday',
  },
  {
    id: 'activity-5',
    type: 'contribution',
    actor: 'Daniel O.',
    text: 'contributed 100 tUSD8 to Community Water Pipeline Repair',
    time: 'Yesterday',
  },
]

export const demoTransactions = [
  {
    id: 'DEMO-4821',
    projectName: 'Community Borehole Restoration',
    type: 'Contribution',
    amount: 250,
    date: '07 Dec 2026',
    status: 'In escrow',
  },
  {
    id: 'DEMO-4796',
    projectName: 'Community Water Pipeline Repair',
    type: 'Contribution',
    amount: 150,
    date: '04 Dec 2026',
    status: 'In escrow',
  },
  {
    id: 'DEMO-4712',
    projectName: 'Solar Streetlight Installation',
    type: 'Contribution',
    amount: 500,
    date: '28 Nov 2026',
    status: 'Awaiting release',
  },
  {
    id: 'DEMO-4688',
    projectName: 'Rural Health Centre Electricity Restoration',
    type: 'Escrow release',
    amount: 15000,
    date: '05 Dec 2026',
    status: 'Completed',
  },
  {
    id: 'DEMO-4621',
    projectName: 'Solar Streetlight Installation',
    type: 'Verification',
    amount: null,
    date: '22 Nov 2026',
    status: 'Recorded',
  },
]

export const demoNotifications = [
  {
    id: 'notification-1',
    type: 'contribution',
    title: 'Contribution confirmed',
    description: 'Your sample contribution to the borehole project is in escrow.',
    time: '18 min ago',
    unread: true,
  },
  {
    id: 'notification-2',
    type: 'verification',
    title: 'Verification evidence added',
    description: 'New night-time photographs are ready for community review.',
    time: '1 hr ago',
    unread: true,
  },
  {
    id: 'notification-3',
    type: 'completed',
    title: 'Project completed',
    description: 'The health centre electricity restoration reached completion.',
    time: '3 hrs ago',
    unread: true,
  },
]

export function findDemoProject(projectId) {
  return demoProjects.find((project) => project.id === projectId) || null
}

export function searchDemoProjects(query) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return demoProjects

  return demoProjects.filter((project) =>
    [project.name, project.community, project.location, project.category]
      .join(' ')
      .toLowerCase()
      .includes(normalized),
  )
}
