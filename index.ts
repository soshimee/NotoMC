import path from "path";
import fs from "fs/promises";
import { fileTypeFromFile } from "file-type";
import { zip } from "zip-a-folder";

const inDir = "./in";
const outDir = "./out";

await fs.rm(outDir, { recursive: true });
await fs.mkdir(outDir, { recursive: true });

const packName = "NotoSans";

const outPackDir = path.join(outDir, packName);
const outFontDir = path.join(outPackDir, "assets/minecraft/font"); 

await fs.mkdir(outFontDir, { recursive: true });

await fs.copyFile(path.join(inDir, "icon.png"), path.join(outPackDir, "pack.png"));

const fonts = [];

let i = 0;

for await (const file of new Bun.Glob("extra/*.ttf").scan(inDir)) {
	const type = await fileTypeFromFile(path.join(inDir, file));
	if (type?.mime !== "font/ttf") {
		console.log(`${file} ${type?.mime}`);
		continue;
	}
	const filename = `noto${i++}.ttf`;
	await fs.copyFile(path.join(inDir, file), path.join(outFontDir, filename));
	fonts.push(filename);
}

for await (const file of new Bun.Glob("main/fonts/NotoSans*/hinted/ttf/*-Regular.ttf").scan(inDir)) {
	const type = await fileTypeFromFile(path.join(inDir, file));
	if (type?.mime !== "font/ttf") {
		console.log(`${file} ${type?.mime}`);
		continue;
	}
	const filename = `noto${i++}.ttf`;
	await fs.copyFile(path.join(inDir, file), path.join(outFontDir, filename));
	fonts.push(filename);
}

await Bun.file(path.join(outPackDir, "pack.mcmeta")).write(JSON.stringify({
	pack: {
		description: "Noto Sans for Minecraft",
		pack_format: 75,
		min_format: 65,
    	max_format: 999
	}
}));

for (let i = 0; i < 16; ++i) {
	await Bun.file(path.join(outFontDir, `default-${i+1}.json`)).write(JSON.stringify({
		providers: fonts.toReversed().map(f => ({
			type: "ttf",
			file: `minecraft:${f}`,
			shift: [0, 0],
			size: 8,
			oversample: i + 1
		}))
	}));
}

await fs.copyFile(path.join(outFontDir, "default-4.json"), path.join(outFontDir, "default.json"));

await zip(outPackDir, `${outDir}/${packName}.zip`);
