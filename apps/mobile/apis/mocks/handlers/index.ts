/** All dummy-data routes. TEMPORARY — see apis/mocks/router.ts. */
import { MockRoute } from '../router';
import account from './account';
import ai from './ai';
import appointments from './appointments';
import assistant from './assistant';
import auth from './auth';
import branches from './branches';
import catalog from './catalog';
import clinic from './clinic';
import dashboard from './dashboard';
import doctors from './doctors';
import inbox from './inbox';
import knowledge from './knowledge';
import lookups from './lookups';
import medical from './medical';
import operations from './operations';
import patientPackages from './patientPackages';
import patients from './patients';
import reports from './reports';
import specialties from './specialties';
import team from './team';
import whatsapp from './whatsapp';

const routes: MockRoute[] = [
  ...auth,
  ...account,
  ...dashboard,
  ...lookups,
  ...patients,
  ...specialties,
  ...appointments,
  ...medical,
  ...inbox,
  ...doctors,
  ...catalog,
  ...patientPackages,
  ...operations,
  ...branches,
  ...clinic,
  ...team,
  ...assistant,
  ...reports,
  ...ai,
  ...knowledge,
  ...whatsapp,
];

export default routes;
