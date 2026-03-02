import { useState } from "react";

export function Coach() {
  const [input, setInput] = useState("");

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-3xl flex-col px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">Spend Coach</h1>
      <p className="mt-1 text-sm text-gray-500">
        Ask me which card to use, where to shop nearby, or how your offers are
        tracking.
      </p>

      {/* Chat area */}
      <div className="mt-4 flex-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex h-full items-center justify-center text-gray-400">
          Start a conversation to get personalized recommendations.
        </div>
      </div>

      {/* Input */}
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // TODO: Send to coach API
          setInput("");
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Which card should I use for groceries?"
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
        >
          Send
        </button>
      </form>

      <p className="mt-2 text-center text-xs text-gray-400">
        RewardWise provides guidance, not financial advice. Verify important
        decisions independently.
      </p>
    </div>
  );
}
