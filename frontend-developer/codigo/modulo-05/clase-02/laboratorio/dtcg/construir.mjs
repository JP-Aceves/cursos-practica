import StyleDictionary from "style-dictionary";

const fichero = process.argv[2];
const sd = new StyleDictionary({
  source: [fichero],
  platforms: {
    css: { transformGroup: "css", buildPath: "salida/", files: [{ destination: "variables.css", format: "css/variables", options: { outputReferences: true } }] },
  },
  log: { verbosity: "verbose" },
});
await sd.buildAllPlatforms();
