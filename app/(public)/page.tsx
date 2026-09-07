import { schoolConfig } from "@/config/school.config";

export default function HomePage() {
  return (
    <main>
      <h1>{schoolConfig.fullName} Varsity Sports Hub</h1>
      <p>Coming soon.</p>
    </main>
  );
}
