import Header from "@/components/layout/Header";
import ApiCommissionForm from "@/features/commission/components/ApiCommissionForm";

export default function NewCommissionPage() {
  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 sm:px-6 lg:h-full lg:min-h-0">
          <ApiCommissionForm />
        </div>
      </main>
    </>
  );
}
