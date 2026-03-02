export function Dashboard() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="mt-2 text-gray-600">
        Welcome to RewardWise. Link your accounts to get started.
      </p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* My Cards */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">My Cards</h2>
          <p className="mt-1 text-sm text-gray-500">
            View your linked cards and reward rates.
          </p>
          <a
            href="/cards"
            className="mt-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            View cards &rarr;
          </a>
        </div>

        {/* Welcome Offers */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Welcome Offers</h2>
          <p className="mt-1 text-sm text-gray-500">
            Track your sign-up bonus progress.
          </p>
          <a
            href="/offers"
            className="mt-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Track offers &rarr;
          </a>
        </div>

        {/* Spend Coach */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Spend Coach</h2>
          <p className="mt-1 text-sm text-gray-500">
            Ask which card to use, find stores, plan spending.
          </p>
          <a
            href="/coach"
            className="mt-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Chat now &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
