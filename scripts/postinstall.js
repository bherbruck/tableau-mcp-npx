#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pipeline } from "node:stream/promises";
import StreamZip from "node-stream-zip";

const TABLEAU_MCP_VERSION = "1.5.2";

async function downloadAndExtractTableauMCP() {
  const url = `https://github.com/tableau/tableau-mcp/releases/download/v${TABLEAU_MCP_VERSION}/tableau-mcp.dxt`;

  // Create extraction directory
  const extractDir = "tableau-mcp";
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tableau-mcp-"));
  const zipPath = path.join(tmpDir, "tableau-mcp.zip");

  try {
    // Download the file using built-in fetch
    console.log("Downloading tableau-mcp.dxt...");
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    await pipeline(response.body, fs.createWriteStream(zipPath));

    // Create extraction directory
    fs.mkdirSync(extractDir, { recursive: true });

    // Extract build/ and node_modules/ folders
    console.log(
      `Extracting build/ and node_modules/ folders to ${extractDir}/...`
    );
    const zip = new StreamZip.async({ file: zipPath });

    const entries = await zip.entries();

    for (const entry of Object.values(entries)) {
      if (
        entry.name.startsWith("build/") ||
        entry.name.startsWith("node_modules/")
      ) {
        const extractPath = path.join(extractDir, entry.name);

        if (entry.isDirectory) {
          fs.mkdirSync(extractPath, { recursive: true });
        } else {
          // Ensure parent directory exists
          const dir = path.dirname(extractPath);
          fs.mkdirSync(dir, { recursive: true });
          await zip.extract(entry, extractPath);
        }
      }
    }

    await zip.close();

    console.log(`Done! Files extracted to ${extractDir}/`);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    // Clean up the entire temporary directory
    console.log("Cleaning up temporary files...");
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch (cleanupError) {
      console.warn(
        "Warning: Could not clean up temporary directory:",
        cleanupError
      );
    }
  }
}

downloadAndExtractTableauMCP();
