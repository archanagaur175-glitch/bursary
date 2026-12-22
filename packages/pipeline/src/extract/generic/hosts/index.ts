import type { GenericHostConfig } from "../config.js";

import { US_ACHE_CONFIG } from "./us-ache.js";
import { US_BERKELEY_CONFIG } from "./us-berkeley.js";
import { US_CFWV_CONFIG } from "./us-cfwv.js";
import { US_DOE_CONFIG } from "./us-doe.js";
import { US_HESC_CONFIG } from "./us-hesc.js";
import { US_IDAHO_CONFIG } from "./us-idaho.js";
import { US_IOWA_CONFIG } from "./us-iowa.js";
import { US_LOSFA_CONFIG } from "./us-losfa.js";
import { US_MHEC_CONFIG } from "./us-mhec.js";
import { US_NSF_CONFIG } from "./us-nsf.js";
import { US_ORISE_CONFIG } from "./us-orise.js";
import { US_UGA_CONFIG } from "./us-uga.js";
import { US_UTAH_CONFIG } from "./us-utah.js";
import { US_UTK_CONFIG } from "./us-utk.js";
import { US_WSAC_CONFIG } from "./us-wsac.js";

/** Approved Wave 1 US hosts, in source-research order (US-01 … US-15). */
export const US_HOST_CONFIGS: readonly GenericHostConfig[] = [
  US_NSF_CONFIG,
  US_DOE_CONFIG,
  US_ORISE_CONFIG,
  US_HESC_CONFIG,
  US_IOWA_CONFIG,
  US_WSAC_CONFIG,
  US_ACHE_CONFIG,
  US_LOSFA_CONFIG,
  US_MHEC_CONFIG,
  US_IDAHO_CONFIG,
  US_CFWV_CONFIG,
  US_BERKELEY_CONFIG,
  US_UGA_CONFIG,
  US_UTK_CONFIG,
  US_UTAH_CONFIG,
];
