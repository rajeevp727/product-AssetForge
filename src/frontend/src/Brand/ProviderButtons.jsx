import ProviderMark from "./ProviderMark";

export default function ProviderButtons({ available = false, showGitHub = true, describedBy }) {
  return (
    <div className="af-providers" aria-label="Sign-in providers" aria-describedby={describedBy}>
      {(showGitHub ? ["Google", "GitHub", "Microsoft"] : ["Google", "Microsoft"]).map(provider =>
        available && provider !== "GitHub" ? (
          <a key={provider} href={`/api/auth/start?provider=${provider.toLowerCase()}`}>
            <ProviderMark provider={provider} />{provider}
          </a>
        ) : (
          <button key={provider} type="button" disabled><ProviderMark provider={provider} />{provider}</button>
        )
      )}
    </div>
  );
}
