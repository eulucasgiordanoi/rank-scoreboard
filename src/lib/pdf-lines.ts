// Lê um PDF e devolve uma linha por atividade, no formato "Nome;multiplicador".
export async function pdfToActivityLines(data: ArrayBuffer): Promise<string> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const lines: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const rows: { y: number; cells: { x: number; end: number; text: string }[] }[] = [];
    for (const item of items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const x = item.transform[4];
      const y = item.transform[5];
      let row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (!row) rows.push((row = { y, cells: [] }));
      row.cells.push({ x, end: x + item.width, text: item.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const row of rows) {
      row.cells.sort((a, b) => a.x - b.x);
      let line = "";
      let end = row.cells[0].x;
      for (const cell of row.cells) {
        const gap = cell.x - end;
        // espaço grande entre textos = outra coluna da tabela
        line += (line && gap > 12 ? ";" : line && gap > 1 ? " " : "") + cell.text;
        end = cell.end;
      }
      // aceita também "Nome 2x" e "Nome - 2x"
      lines.push(line.trim().replace(/\s*[-–—:]?\s+(\d+(?:[.,]\d+)?)\s*x$/i, ";$1"));
    }
  }
  return lines.join("\n");
}
