const MANIFEST_URL =
  "https://raw.githubusercontent.com/ivarhuang/ivarhuang-lumina-beauty/main/firmware/latest.json";

type FirmwareRelease = {
  version: string;
  url: string;
  sha256: string;
  size: number;
};

type FirmwareManifest = {
  product: string;
  releases?: FirmwareRelease[];
};

function isApprovedRelease(release: FirmwareRelease, version: string) {
  try {
    const url = new URL(release.url);
    return (
      release.version === version &&
      url.protocol === "https:" &&
      url.hostname === "github.com" &&
      url.pathname ===
        `/ivarhuang/ivarhuang-lumina-beauty/releases/download/fw-v${version}/A1_FW_${version}.dfu.bin`
    );
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const version = new URL(request.url).searchParams.get("version") ?? "";

  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    return new Response("Invalid firmware version", { status: 400 });
  }

  try {
    const manifestResponse = await fetch(`${MANIFEST_URL}?refresh=${Date.now()}`, {
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github.raw+json",
        "User-Agent": "LUMINA-A1-Web",
      },
    });

    if (!manifestResponse.ok) {
      return new Response("Firmware manifest is unavailable", { status: 502 });
    }

    const manifest = (await manifestResponse.json()) as FirmwareManifest;
    const release = manifest.releases
      ?.slice(0, 3)
      .find((item) => item.version === version);

    if (
      manifest.product !== "A1" ||
      !release ||
      !isApprovedRelease(release, version)
    ) {
      return new Response("Firmware version is unavailable", { status: 404 });
    }

    const firmwareResponse = await fetch(release.url, { cache: "no-store" });
    if (!firmwareResponse.ok) {
      return new Response("Firmware download failed", { status: 502 });
    }

    const firmware = await firmwareResponse.arrayBuffer();
    if (firmware.byteLength !== release.size) {
      return new Response("Firmware file size mismatch", { status: 502 });
    }

    return new Response(firmware, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="A1_FW_${version}.dfu.bin"`,
        "Content-Length": String(firmware.byteLength),
        "Content-Type": "application/octet-stream",
      },
    });
  } catch {
    return new Response("Firmware service is unavailable", { status: 502 });
  }
}
