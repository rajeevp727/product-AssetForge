export function isDemoPreview(flag, hostname) {
  return flag === "true" &&
    /^product-asset-forge-(?:git-[a-z0-9-]+|[a-z0-9]+)-rajeevs-pvt-ltds-projects\.vercel\.app$/.test(hostname);
}
