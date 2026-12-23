/**
 * Backend origin (the NestJS API). Set EXPO_PUBLIC_API_URL in `.env.local`,
 * e.g. EXPO_PUBLIC_API_URL=http://192.168.1.10:4000 for a device on the LAN.
 */
const DomainUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export default DomainUrl;
