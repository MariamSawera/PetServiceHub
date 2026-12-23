import { ArrowLeft, Inbox } from "lucide-react";
import { Link } from "react-router-dom";
import ContactInbox from "../../Admin/components/ContactInbox";

export default function ProviderMessagesPage() {
  return (
    <main className="min-h-[70vh] bg-[var(--theme-bg)] px-5 py-8 md:px-12 md:py-12">
      <div className="mx-auto max-w-[1400px]">
        <Link
          to="/provider/dashboard"
          className="inline-flex items-center gap-2 text-sm font-bold text-teal-700 hover:text-teal-900"
        >
          <ArrowLeft size={16} />
          Provider dashboard
        </Link>
        <div className="mb-6 mt-6 flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Inbox size={21} />
          </span>
          <div>
            <h1 className="text-2xl font-black text-slate-950">Clinic messages</h1>
            <p className="mt-1 text-sm text-slate-600">
              Messages for clinics assigned to your provider account.
            </p>
          </div>
        </div>
        <ContactInbox scope="provider" />
      </div>
    </main>
  );
}
