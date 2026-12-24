import type { Entry } from '../types'

export const openai: Entry = {
  slug: 'openai',
  org: 'OpenAI Student Collective',
  role: 'Campus Lead',
  start: '2026-09',
  end: '2027-04',
  endExpected: true,
  lane: 'work',
  location: 'Provo, UT',
  logo: '/logos/openai.jpg',
  summary: 'Campus Lead',
  story: [],
  sections: [
    {
      showOnResume: true,
      items: [
        {
          text: "Planned, promoted, and ran the workshop that drew over 250 students, making it the Student Collective's largest U.S. workshop of the year.",
        },
        {
          text: 'Led build nights with Leland and an ideation hackathon for San Francisco startup Daentra.',
        },
        {
          text: "OpenAI selected me as BYU's Campus Lead after interviews. While preparing campus events, I discussed AI policy, implementation, and organizational risks with OpenAI staff and BYU faculty.",
        },
      ],
    },
  ],
  media: [
    {
      src: '/media/openai3.webp',
      alt: 'Students with laptops fill a BYU lecture hall for the OpenAI Student Collective workshop',
    },
    {
      src: '/media/openai1.webp',
      alt: 'Workshop attendees gather beneath international flags in the atrium',
      short: true,
    },
    {
      src: '/media/openai2.webp',
      alt: 'A presenter speaks to students beneath a projected software demo',
      short: true,
    },
  ],
}
