import {rmSync} from 'node:fs';
rmSync(new URL('../js/',import.meta.url),{recursive:true,force:true});
