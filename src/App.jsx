import NewPortfolio from './components/NewPortfolio';
import { profile as base } from './data/profile';
import { contact } from './content/edition';

// The email is written once, in content/edition.ts; the sections read it from the profile they are given
const profile = { ...base, contact: { ...base.contact, email: contact.email } };

const App = () => (
  <NewPortfolio profile={profile} />
);

export default App;
