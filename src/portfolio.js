// All the words on the site live here. Wrap words in **double stars** to
// make them stand out. Edit this file, then run `npm run build`.

const email = "nacdeshpande@gmail.com";
const phone = "+91 96659 57586";
const linkedin = "https://www.linkedin.com/in/nachiketdeshpande11/";
const github = "https://github.com/Nachiket11";
// To update the résumé, use "Manage versions" on the file in Google Drive: the
// link stays the same.
const resume =
  "https://drive.google.com/file/d/13MHdgz5MAEpwOE6ocLIbWJMeMIk-oCq7/view?usp=sharing";

// Opening screen. `scene` picks the animation, see src/site/shapes.js.
const intro = {
  title: "Program Manager",
  lead:
    "Driving cross-functional execution across AI infrastructure, manufacturing, NPI and enterprise operations.",
  // `proof` shows when someone hovers over, taps or tabs to the name.
  areas: [
    {
      name: "Program Governance",
      proof: "KPI tracking across **700+ feature requests** and **17 dashboards** at Qualcomm",
      scene: "plan",
    },
    {
      name: "Data Center",
      proof: "Central program management for **10+ tech teams** in Qualcomm’s data center software division",
      scene: "racks",
    },
    {
      name: "Product Operations",
      proof: "Global operations for **4,300 clients**, led with a team of 32",
      scene: "ops",
    },
    {
      name: "New Product Introduction (NPI)",
      proof: "Change-related delays cut by **20%** across NPI programs at Tesla",
      scene: "npi",
    },
    {
      name: "Supply Chain",
      proof: "A **$1.2M** equipment transfer from a key supplier, handed over in 2 months",
      scene: "supply",
    },
  ],
  credentials: "PMP, Lean Six Sigma Black Belt, MS in Engineering Management from USC",
};

const fit = {
  title: "Program impact",
  roles: [
    {
      name: "Technical program management (TPM)",
      results: [
        { figure: "40%", text: "lower decision latency for VPs and Sr. Directors through SQL and Power BI traceability" },
        { figure: "15+ hrs", text: "of PM admin saved weekly by a risk-modeling AI agent" },
      ],
    },
    {
      name: "Engineering program management (EPM)",
      results: [
        { figure: "$8M", text: "in opportunity cost saved through 8D root cause analysis at Tesla" },
        { figure: "28%", text: "fewer late changes at Tata Motors, saving $50K+" },
      ],
    },
    {
      name: "Operations program management (OPM)",
      results: [
        { figure: "4,300", text: "clients served worldwide, leading a team of 32" },
        { figure: "$1.2M", text: "supplier equipment transfer completed in 2 months" },
      ],
    },
  ],
};

const jobs = [
  {
    company: "Qualcomm",
    url: "https://www.qualcomm.com/",
    title: "Senior Program Analyst (Data Center AI)",
    dates: "March 2026 – Present",
    location: "Hyderabad, India",
    scene: "chip",
    summary:
      "Central program management for the software division of Qualcomm’s Data Center AI program, driving planning, governance and executive reporting across 10+ tech teams for VP and SVP stakeholders.",
    results: [
      { figure: "10+", text: "tech teams reporting to the program team" },
      { figure: "40%", text: "cut in decision latency for VPs and Sr. Directors" },
      { figure: "15+ hrs", text: "of PM admin saved every week" },
      { figure: "90%", text: "less time spent on documentation" },
    ],
    // Opening a theme also changes the particle shape to its `scene`.
    groups: [
      {
        name: "Program execution and governance",
        scene: "plan",
        points: [
          "Established KPI-driven tracking across **700+ feature requests** and **17 reporting dashboards**, so leadership can monitor milestone commitments, execution health and delivery risks in one place.",
          "Architected multi-tier traceability in SQL and Power BI, from Product Requests to Feature Requests to Change Requests, reducing decision-making latency for VPs and Sr. Directors by **40%**.",
        ],
      },
      {
        name: "Cross-functional leadership",
        scene: "hub",
        points: [
          "Represent the software division to VP and SVP stakeholders as part of the central program team, with **10+ tech teams** reporting in.",
          "Coordinated engineering planning across software, infrastructure and program management, aligning milestone dependencies, resource commitments and execution priorities.",
          "Earlier in the role, served as the sole site contact in Bangalore, linking tech teams with the PMO in Hyderabad and executives in San Diego and Santa Clara.",
        ],
      },
      {
        name: "Risk management and delivery",
        scene: "dashboard",
        points: [
          "Deployed a risk-modeling AI agent that identifies Change Request blockers and prescribes mitigations, cutting weekly PM admin by **15+ hours**.",
          "Automated “At Risk” escalations from Jira velocity trends and backlog analytics, so mitigation starts early.",
          "Developed milestone variance, planning health and execution metrics that expose schedule deviations and delivery dependencies.",
        ],
      },
      {
        name: "Resource and capacity planning",
        scene: "racks",
        points: [
          "Managed milestone-aligned infrastructure demand planning, coordinating server and bench requirements across engineering teams.",
          "Preserved **100%** of existing team-level demand commitments during a schedule realignment, while improving visibility into weekly capacity.",
        ],
      },
      {
        name: "Automation and digital transformation",
        scene: "chip",
        points: [
          "Led the move of **17 Power BI report pages** and **440 visuals** toward an integrated program management platform with executive reporting, action items, meeting tracking and automated KPIs.",
          "Developed an AI-assisted workflow that turns unstructured Map Day discussions into project plans and execution trackers, reducing documentation time by **90%**.",
        ],
      },
    ],
  },
  {
    company: "ABS Certifications",
    url: "https://abscipl.com/",
    title: "Operations Program Manager (Founder Board Member)",
    dates: "October 2021 – March 2026",
    location: "Pune, India",
    scene: "globe",
    summary:
      "Directed global operations as a founder board member, establishing the governance, reporting and digital platform behind worldwide certification services.",
    results: [
      { figure: "4,300", text: "clients served worldwide" },
      { figure: "32", text: "people led across operations" },
      { figure: "20%", text: "faster project delivery" },
    ],
    points: [
      "Directed global business operations, leading a team of 32 to deliver services to **4,300 clients** worldwide.",
      "Orchestrated the migration of manual audit processes to a digital enterprise platform, reducing client preparation time by **20%**.",
      "Established a standardized RACI framework across Engineering, Software and Operations, reducing decision-making latency by **3 days**.",
      "Designed KPI dashboards for schedule, resource utilization and financial variance, cutting reporting delays by **30%**.",
      "Improved project delivery timelines by **20%** using Agile sprints, streamlining audit planning and backlog grooming.",
      "Built ISO 9001, 13485, 14001 and IATF certification operations across **6 countries**.",
    ],
  },
  {
    company: "Tesla",
    url: "https://www.tesla.com/",
    title: "Quality Systems Intern",
    dates: "May 2024 – August 2024",
    location: "San Jose, USA",
    scene: "car",
    summary:
      "Drove root cause analysis, change control and risk tracking across new product introduction programs.",
    results: [
      { figure: "$8M", text: "in opportunity cost saved" },
      { figure: "20%", text: "fewer change-related delays" },
      { figure: "95%", text: "on-time delivery" },
    ],
    points: [
      "Led root cause analysis of the MP2XL shipping issue using 8D failure analysis, saving **$8 million** in opportunity cost.",
      "Reduced change-related delays by **20%** by orchestrating the ECN implementation flow and updating SOPs across NPI programs.",
      "Maintained RAID logs of project risks and dependencies, helping achieve **95%** on-time delivery.",
      "Trained **20+ technicians** on PFMEA and 5S, raising audit readiness and reducing line-side incidents.",
    ],
  },
  {
    company: "Tata Motors",
    url: "https://www.tatamotors.com/",
    title: "Technical Program Manager Intern",
    dates: "August 2021 – October 2021",
    location: "Pune, India",
    scene: "robot",
    summary:
      "Managed a supplier equipment transfer and engineering change control across the product lifecycle.",
    results: [
      { figure: "$1.2M", text: "equipment transfer managed" },
      { figure: "28%", text: "fewer late changes" },
      { figure: "$50K+", text: "saved" },
    ],
    points: [
      "Decreased late changes by **28%**, saving **$50K+** through proactive lifecycle management with PLM tools (ECOs and BOMs).",
      "Managed the **$1.2M** transfer of critical equipment from a key supplier through weekly audits and standardized tracking, completing the handover in 2 months.",
      "Validated line processes with PFMEA, capability studies and PPAP for pre-launch quality.",
    ],
  },
];

const earlier = {
  title: "Earlier roles",
  scene: "crane",
  jobs: [
    {
      company: "Ramasa Cranes",
      url: "https://www.linkedin.com/company/ramasa-cranes-private-limited/",
      title: "Supply Chain Management Intern",
      dates: "October 2020 – July 2021",
      points: [
        "Analyzed vendor performance and procurement lead times, reducing average sourcing delays by **18%**.",
        "Implemented a reorder point inventory model, optimizing raw material stock and avoiding production halts.",
        "Assisted in ERP-based tracking of purchase orders, improving visibility into order status and payment cycles.",
      ],
    },
    {
      company: "SAM Integrations",
      url: "https://www.linkedin.com/company/sam-integration/about/",
      title: "Quality Engineer Intern",
      dates: "August 2020 – October 2020",
      points: [
        "Developed full PPAP documentation for a fuel sender component, approved by a Tier-1 automotive OEM.",
        "Built a part-tracking and traceability system, reducing quality errors by **40%**.",
        "Coordinated with supplier and design teams to align documentation with engineering revisions.",
      ],
    },
  ],
};

const skills = {
  title: "Skills and tools",
  groups: [
    {
      name: "Program management",
      items:
        "Project lifecycle management, governance frameworks (RACI, WBS), risk management, change management, financial forecasting, stakeholder communication, vendor management, contract negotiation, Agile, Waterfall",
    },
    {
      name: "Manufacturing and supply chain",
      items:
        "Phase gate (NPI), demand planning, MRP, MPS, BOM, FMEA, process improvement",
    },
    {
      name: "Software",
      items:
        "Microsoft Project, Jira, Confluence, Power BI, SQL, Power Automate, Excel, SAP, CATIA",
    },
  ],
};

const projects = [
  {
    name: "Pro-Fit Smart Training Vest",
    meta: "Product Manager, December 2024",
    text:
      "Piloted a training vest with ECG and IMU sensors, enhancing product functionality by **30%**. Led Agile sprint planning and prototype delivery across the hardware and app teams.",
  },
  {
    name: "Muesli supply chain optimization",
    meta: "May 2024, with SAP",
    text:
      "Managed production of 12 muesli SKUs, streamlining MRP and MPS to generate **$6.39M**.",
  },
  {
    name: "USC Housing App",
    meta: "December 2023, with Python and Trello",
    text:
      "Led the project, driving risk assessment, NPV analysis and organizational change management.",
  },
];

const certifications = [
  {
    name: "PMP",
    issuer: "PMI",
    url: "https://www.credly.com/badges/6b9b8c8d-f7ec-4d3f-a544-307f2943afb7/public_url",
  },
  {
    name: "Lean Six Sigma Black Belt",
    issuer: "The Council for Six Sigma Certification",
    url: "https://drive.google.com/file/d/1w68knFdrVxBn7LZ9UJy0tum41ZxHi_WZ/view?usp=drive_link",
  },
  {
    name: "ISO 9001:2015 Lead Auditor",
    issuer: "DNV",
    url: "https://drive.google.com/file/d/1g8JvxX4IRVIzya_d-qOpRvlUAB3mzP7p/view?usp=drive_link",
  },
  {
    name: "Google Cloud Fundamentals: Core Infrastructure",
    issuer: "Google Cloud Training",
    url: "https://www.coursera.org/account/accomplishments/records/6HZ7QN8VQ7AH",
  },
  {
    name: "Python for Everybody",
    issuer: "University of Michigan",
    url: "https://www.coursera.org/account/accomplishments/specialization/EZTAS3B9HT6L",
  },
  {
    name: "Capstone: Retrieving, Processing, and Visualizing Data with Python",
    issuer: "University of Michigan",
    url: "https://www.coursera.org/account/accomplishments/certificate/L9DEHWW2QANY",
  },
];

const degrees = [
  {
    school: "University of Southern California",
    url: "https://www.usc.edu/",
    degree: "Master of Science, Engineering Management",
    meta: "August 2023 – May 2025, GPA 3.9/4",
  },
  {
    school: "Pimpri Chinchwad College of Engineering",
    url: "http://www.pccoepune.com/",
    degree: "Bachelor of Engineering, Mechanical Engineering",
    meta: "Savitribai Phule Pune University, July 2018 – May 2022, GPA 9.7/10",
  },
];

const contact = {
  title: "Get in touch",
  text: "For program management in data center, supply chain and product operations.",
};

export {
  email,
  phone,
  linkedin,
  github,
  resume,
  intro,
  fit,
  jobs,
  earlier,
  skills,
  projects,
  certifications,
  degrees,
  contact,
};
