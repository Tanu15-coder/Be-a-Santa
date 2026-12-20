import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Loading, Notice, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { NgoForm } from "./NgoForm";

export function Profile() {
  const { data: ngo, error, reload } = useLoad(backend.getMyNgo);
  const [saved, setSaved] = useState(false);

  if (error) return <Trouble message={error} onRetry={reload} />;
  if (ngo === undefined) return <Loading />;
  if (ngo === null) return <Navigate to="/ngo/register" replace />;

  return (
    <div className="narrow stack">
      <PageHeader title="Your profile">Donors see these details next to everything you post.</PageHeader>
      <NgoForm
        ngo={ngo}
        submitLabel="Save profile"
        onSave={async (input) => {
          setSaved(false);
          await backend.updateMyNgo(input);
          setSaved(true);
        }}
      />
      {saved && <Notice tone="good">Profile saved.</Notice>}
    </div>
  );
}
