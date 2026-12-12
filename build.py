# Gera celular/index.html (caderno + partidas + Showdown). Rodar: python build.py
import html, re, json, base64, pathlib, datetime
here = pathlib.Path(__file__).resolve().parent
base = here.parent
topics = []

def inline(t):
    t = html.escape(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    t = re.sub(r"(https://[^\s<]+)", r'<a href="\1" target="_blank" rel="noopener">\1</a>', t)
    return t

def md(text):
    out, lst, tbl = [], 0, []
    def flush():
        if not tbl: return
        head = [c.strip() for c in tbl[0].strip("|").split("|")]
        rows = [[c.strip() for c in r.strip("|").split("|")] for r in tbl[2:]]
        out.append('<div class="scroll"><table class="stack"><thead><tr>' + "".join(f"<th>{inline(h)}</th>" for h in head) + "</tr></thead><tbody>"
                   + "".join("<tr>" + "".join(f'<td data-l="{html.escape(head[i] if i < len(head) else "")}">{inline(c)}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows) + "</tbody></table></div>")
        tbl.clear()
    for line in text.splitlines():
        if line.startswith("|"): tbl.append(line); continue
        flush()
        m = re.match(r"^(\s*)(?:- |\d+\. )(.*)", line)
        if m:
            d = len(m.group(1)) // 2 + 1
            while lst < d: out.append("<ul>"); lst += 1
            while lst > d: out.append("</ul>"); lst -= 1
            out.append(f"<li>{inline(m.group(2))}</li>"); continue
        while lst: out.append("</ul>"); lst -= 1
        if line.startswith("# "): continue
        if line.startswith("## "): out.append(f"<h3>{inline(line[3:])}</h3>")
        elif line.strip(): out.append(f"<p>{inline(line)}</p>")
    flush()
    while lst: out.append("</ul>"); lst -= 1
    return "\n".join(out)

# partidas do Claude a partir do histórico
hist = (base / "historico-partidas.md").read_text(encoding="utf-8")
replays = {int(n): u for n, u in re.findall(r"- Partida (\d+): (https://\S+)", hist)}
partidas = []
for n, op, res, dest in re.findall(r"^\| (\d+) \| (.+?) \| ([VD]) \| (.+?) \|$", hist, re.M):
    n = int(n)
    partidas.append({"data": "28/11" if n <= 6 else "29/11", "conta": "Claude", "op": op, "res": res, "rating": "",
                     "destaque": f"Partida {n}. {dest}", "replay": replays.get(n, ""), "n": n})
for jogo, time, op, res, turnos, rat, rep in re.findall(r"^\| ([AB]\d) \| (.+?) \| (.+?) \| (.+?) \| (\d+) \| (.+?) \| (\S+) \|$", hist, re.M):
    if "INVÁLIDA" in res: continue
    partidas.append({"data": "01/12", "conta": "Claude", "op": op.split(":")[0], "res": res[0], "rating": rat.replace("−", "-"),
                     "destaque": f"Teste A/B, jogo {jogo} ({time}), {turnos} turnos. Time deles: {op.split(':',1)[-1].strip()}", "replay": rep})
partidas.reverse()
partidas = json.loads((here / "partidas-extra.json").read_text(encoding="utf-8")) + partidas

sprites = {p.stem: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode() for p in (here / "sprites").glob("*.png")}
times = [
  {"nome": "Time atual: Sol + Chuva", "sub": "09/12 · walbbeerr 3V-0D, Claude 3V-2D", "mons": ["talonflame","miraidon","calyrex-shadow","kyogre","torkoal","magearna"]},
  {"nome": "Trick Room (walbbeerr)", "sub": "Teste A/B: 2V-1D", "mons": ["kyogre","calyrex-ice","amoonguss","magearna","annihilape","farigiraf"]},
  {"nome": "Claude v2", "sub": "Teste A/B: 1V-2D", "mons": ["kyogre","calyrex-shadow","zacian-crowned","incineroar","whimsicott","amoonguss"]},
  {"nome": "Claude v1", "sub": "Partidas 1-30: 22V-8D", "mons": ["kyogre","calyrex-shadow","zacian-crowned","incineroar","tornadus","amoonguss"]},
]
def limpa_times(t):
    """tira do site as notas de bastidor (reimportar, nomes no Teambuilder, referências a arquivos)"""
    import re
    linhas = [l for l in t.splitlines() if not l.startswith("# ") and "historico-partidas.md" not in l and "reimportar" not in l]
    t = chr(10).join(linhas)
    t = re.sub(r', "[^"]+"( no Teambuilder)?', "", t)
    return t

data = {
  "hoje": datetime.date.today().strftime("%d/%m/%Y"),
  "topicos": [{"id": k, "nome": n, "ico": i, "html": md((base / (k + ".md")).read_text(encoding="utf-8"))} for k, n, i in topics],
  "timesHtml": md(limpa_times((base / "times.md").read_text(encoding="utf-8"))),
  "partidas": partidas, "times": times, "sprites": sprites,
  "rating": {"Claude": 1232, "walbbeerr": 1329},
}
js = json.dumps(data, ensure_ascii=False).replace("</", r"<\/")
page = (here / "template.html").read_text(encoding="utf-8").replace("/*DADOS*/null", js)
page = page.replace("/*LIQUIDO_CSS*/", (here / "liquido.css").read_text(encoding="utf-8")).replace("/*TEMA_CSS*/", (here / "tema.css").read_text(encoding="utf-8")).replace("/*SINAL_CSS*/", (here / "tema-sinal.css").read_text(encoding="utf-8")).replace("/*TEMA_JS*/", (here / "tema.js").read_text(encoding="utf-8").replace("</", r"<\/")).replace("/*LIQUIDO_JS*/", (here / "liquido.js").read_text(encoding="utf-8").replace("</", r"<\/"))
(here / "index.html").write_text(page, encoding="utf-8")
print("ok", len(page), "partidas:", len(partidas), "sprites:", len(sprites))
