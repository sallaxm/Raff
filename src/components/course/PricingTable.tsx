import { approvalReward, PRICE_TIERS, uploaderShare } from "@/lib/credits";

/** Credit prices and rewards by file length. Mirrors migration 054. */
export default function PricingTable() {
  return (
    <div>
      <div className="no-scrollbar overflow-x-auto rounded-2xl bg-[#f2f2f7] dark:bg-[#2c2c2e]">
        <table className="w-full whitespace-nowrap text-left text-[13px] sm:text-sm">
          <thead>
            <tr className="text-[13px] text-[#6e6e73] dark:text-[#98989f]">
              <th className="px-3 py-2.5 font-medium sm:px-4">Length</th>
              <th className="px-2 py-2.5 text-right font-medium">Price</th>
              <th className="px-2 py-2.5 text-right font-medium">Earn each</th>
              <th className="px-3 py-2.5 text-right font-medium sm:px-4">Approved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06] tabular-nums dark:divide-white/[0.08]">
            {PRICE_TIERS.map((t) => (
              <tr key={t.label}>
                <td className="px-3 py-2.5 sm:px-4">{t.label}</td>
                <td className="px-2 py-2.5 text-right font-semibold">{t.price}</td>
                <td className="px-2 py-2.5 text-right">+{uploaderShare(t.price)}</td>
                <td className="px-3 py-2.5 text-right sm:px-4">
                  +{approvalReward(t.price, "Other")} <span className="muted">/</span> +
                  {approvalReward(t.price, "Notes")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] muted">
        Earn each: what the uploader gets per download. Approved: one-time reward, the second number for your own
        notes, study guides, worked examples, summaries, cheat sheets and labs.
      </p>
    </div>
  );
}
