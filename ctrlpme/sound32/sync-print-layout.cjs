const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const stylesheet = '<link rel="stylesheet" href="sound32-print.css">';
const files = fs.readdirSync(__dirname).filter(file => /^sound32-\d\d\.html$/.test(file)).sort();
assert.equal(files.length, 11);

function syncSheet(file, pilot = false) {
    const filename = path.join(__dirname, file);
    const original = fs.readFileSync(filename, "utf8");
    const separator = original.includes("\r\n") ? "\r\n" : "\n";
    let html = original.replace(/\r\n/g, "\n")
        .replace("corner-pilot.css", "sound32-print.css")
        .replace("sound-corner-pilot", "sound32-print")
        .replaceAll("pilot-corners", "sound32-corners")
        .replaceAll("pilot-corner--lower", "sound32-corner--lower");
    if (!html.includes(stylesheet)) {
        html = html.replace("</head>", "    " + stylesheet + "\n</head>");
    }
    if (!/<body class="[^"]*\bsound32-print\b/.test(html)) {
        html = html.replace(/<body class="([^"]+)"/, '<body class="$1 sound32-print"');
    }
    let count = 0;
    html = html.replace(/<article class="card --sound card--sound"[\s\S]*?<\/article>/g, article => {
        count++;
        if (article.includes('class="sound32-corners"')) return article;
        const indices = [];
        const content = article.replace(/^[ \t]*<span class="card__sound-deck"><span>([DNE$])<\/span><\/span>\n/gm,
            (_, index) => {
                indices.push(index);
                return "";
            });
        assert.equal(indices.length, 2, file);
        return content.replace(/^(\s*)<\/article>$/m, (_, indent) => [
            indent + '    <div class="sound32-corners">',
            indent + '        <span class="card__sound-deck"><span>' + indices[0] + '</span></span>',
            indent + '        <span class="card__sound-deck sound32-corner--lower"><span>' + indices[1] + '</span></span>',
            indent + "    </div>",
            indent + "</article>"
        ].join("\n"));
    });
    assert.equal(count, !pilot && file === "sound32-11.html" ? 6 : 9, file);
    assert.equal((html.match(/class="sound32-corners"/g) ?? []).length, count, file);
    const updated = html.replace(/\n/g, separator);
    if (updated !== original) fs.writeFileSync(filename, updated);
}

for (const file of files) syncSheet(file);
syncSheet("corner-pilot.html", true);
