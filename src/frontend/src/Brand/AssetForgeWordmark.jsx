import "./AssetForgeWordmark.css";

export default function AssetForgeWordmark() {
  return (
    <div className="af-wordmark">
      <img alt="" width="50" height="50" src={`${process.env.PUBLIC_URL ?? ""}/assetforge-icon.svg`} />
      <span>AssetForge</span>
    </div>
  );
}
