import type { SiteData } from "./types";

/** An invented clinic, for previews in the catalogue only. */
export const SAMPLE_SITE: SiteData = {
  name: { ar: "مركز نور الطبي", en: "Nour Medical Center" },
  tagline: {
    ar: "ثمانية تخصصات تحت سقف واحد، وفريق يعرفك بالاسم.",
    en: "Eight specialties under one roof, and a team that knows you by name.",
  },
  logoUrl: null,
  phone: "0100 000 0000",
  whatsapp: "201000000000",
  email: "hello@example.com",
  socials: [
    { platform: "facebook", url: "#" },
    { platform: "instagram", url: "#" },
    { platform: "youtube", url: "#" },
  ],
  branches: [
    {
      id: "new-cairo",
      name: { ar: "التجمع الخامس", en: "New Cairo" },
      address: {
        ar: "شارع التسعين الشمالي، مبنى ١٢، الدور الثالث",
        en: "12 North 90th St, 3rd floor",
      },
      phone: "0100 000 0001",
      mapsUrl: "#",
      hours: [
        {
          days: { ar: "السبت – الأربعاء", en: "Sat – Wed" },
          time: { ar: "١٠ ص – ١٠ م", en: "10 am – 10 pm" },
        },
        { days: { ar: "الخميس", en: "Thu" }, time: { ar: "١٠ ص – ٥ م", en: "10 am – 5 pm" } },
        { days: { ar: "الجمعة", en: "Fri" }, time: { ar: "مغلق", en: "Closed" } },
      ],
    },
    {
      id: "zayed",
      name: { ar: "الشيخ زايد", en: "Sheikh Zayed" },
      address: {
        ar: "محور ٢٦ يوليو، مول النخيل، عيادة ٢٠٤",
        en: "26th of July Axis, Palm Mall, unit 204",
      },
      phone: "0100 000 0002",
      mapsUrl: "#",
      hours: [
        {
          days: { ar: "السبت – الخميس", en: "Sat – Thu" },
          time: { ar: "١٢ م – ٩ م", en: "12 pm – 9 pm" },
        },
        { days: { ar: "الجمعة", en: "Fri" }, time: { ar: "مغلق", en: "Closed" } },
      ],
    },
    {
      id: "maadi",
      name: { ar: "المعادي", en: "Maadi" },
      address: { ar: "شارع ٩، أعلى البنك، الدور الأول", en: "Road 9, above the bank, 1st floor" },
      phone: "0100 000 0003",
      mapsUrl: "#",
      hours: [
        { days: { ar: "يوميًا", en: "Daily" }, time: { ar: "١١ ص – ٨ م", en: "11 am – 8 pm" } },
      ],
    },
  ],
  specialties: [
    {
      id: "dental",
      icon: "smile",
      name: { ar: "الأسنان", en: "Dentistry" },
      description: { ar: "زراعة وتقويم وتجميل", en: "Implants, braces, cosmetic" },
    },
    {
      id: "derma",
      icon: "sparkles",
      name: { ar: "الجلدية والتجميل", en: "Dermatology" },
      description: { ar: "بشرة وشعر وليزر", en: "Skin, hair and laser" },
    },
    {
      id: "eyes",
      icon: "eye",
      name: { ar: "العيون", en: "Ophthalmology" },
      description: { ar: "ليزك ومياه بيضاء", en: "LASIK and cataract" },
    },
    {
      id: "kids",
      icon: "baby",
      name: { ar: "الأطفال", en: "Pediatrics" },
      description: { ar: "متابعة وتطعيمات", en: "Check-ups and vaccines" },
    },
    {
      id: "bones",
      icon: "bone",
      name: { ar: "العظام", en: "Orthopedics" },
      description: { ar: "مفاصل وإصابات ملاعب", en: "Joints and sports injuries" },
    },
    {
      id: "heart",
      icon: "heart",
      name: { ar: "القلب", en: "Cardiology" },
      description: { ar: "رسم قلب وإيكو", en: "ECG and echo" },
    },
    {
      id: "ent",
      icon: "ear",
      name: { ar: "الأنف والأذن", en: "ENT" },
      description: { ar: "سمع وجيوب أنفية", en: "Hearing and sinuses" },
    },
    {
      id: "internal",
      icon: "stethoscope",
      name: { ar: "الباطنة", en: "Internal medicine" },
      description: { ar: "سكر وضغط وجهاز هضمي", en: "Diabetes, blood pressure, GI" },
    },
  ],
};
