import { Navigate, useNavigate } from "react-router-dom";
import { Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { NgoForm } from "./NgoForm";

export function Register() {
  const navigate = useNavigate();
  const { data: ngo, error, reload } = useLoad(backend.getMyNgo);

  if (error) return <Trouble message={error} onRetry={reload} />;
  if (ngo === undefined) return <Loading />;
  if (ngo) return <Navigate to="/ngo" replace />;

  return (
    <div className="narrow stack">
      <PageHeader title="Register your organization">
        An admin checks your documents before your profile goes live. After that you can post what you need.
      </PageHeader>
      <NgoForm
        submitLabel="Send for approval"
        onSave={async (input) => {
          await backend.registerNgo(input);
          navigate("/ngo", { replace: true });
        }}
      />
    </div>
  );
}
