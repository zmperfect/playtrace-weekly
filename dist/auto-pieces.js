"use strict";

(() => {
  const ink = "#241947";
  const paper = "#fffdf5";

  // Trace all outer shapes underneath the artwork to make one continuous sticker rim.
  function sticker(draw) {
    const rim = [], art = [];
    function piece(color, path) {
      rim.push(path);
      art.push(`<path fill="${color}" stroke="${ink}" stroke-width="3.5" d="${path}"/>`);
    }
    function paint(color, path) {
      art.push(`<path fill="${color}" d="${path}"/>`);
    }
    function line(path, width = 2.6, color = ink) {
      art.push(`<path fill="none" stroke="${color}" stroke-width="${width}" d="${path}"/>`);
    }
    function dot(color, x, y, r, h = r) {
      art.push(`<ellipse fill="${color}" cx="${x}" cy="${y}" rx="${r}" ry="${h}"/>`);
    }
    draw(piece, paint, line, dot);
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round"><path d="${rim.join(" ")}" fill="none" stroke="${paper}" stroke-width="7.5"/>${art.join("")}</g></svg>`;
  }

  const guard = sticker((piece, paint, line, dot) => {
    // Riveted boots, blue coat, and a half-raised gauntlet.
    piece("#3862b9", "M25 74L44 79L42 92Q27 96 16 92Q12 83 25 81ZM53 79L71 74L80 88Q80 95 56 92Z");
    paint("#72dcff", "M18 88Q21 83 34 84L34 88ZM62 84L72 81L76 86H62Z");
    piece("#43bdeb", "M23 59Q47 51 69 62L67 79Q47 91 23 79Z");
    paint("#2b64a8", "M24 63H64V75L40 81L24 76Z");
    line("M27 76L45 81L61 77", 3, "#ffe572");
    piece("#59dbff", "M12 57Q25 53 28 68L24 78Q13 84 7 74Q3 65 12 57Z");
    paint("#3273c9", "M8 69Q16 75 25 68L23 77Q12 82 8 69Z");
    line("M13 60L20 64M11 64L17 68", 2);
    // A windswept scarlet plume.
    piece("#ff4f80", "M40 23Q47 2 67 6Q83 8 85 26L74 22L75 30Q62 18 52 26Z");
    paint("#bd306d", "M50 22Q59 10 78 22L73 20L74 28Q65 19 50 24Z");
    line("M56 11Q64 8 71 12", 3, "#ffc1b2");
    piece("#ffc54c", "M38 23L40 16Q47 13 54 17L55 25Z");
    // Helmet dome and cheek guards.
    piece("#4bcaf4", "M12 48C11 27 28 19 44 19C65 19 78 32 76 54Q73 72 46 73Q15 74 12 48Z");
    paint("#9ef8fb", "M15 43Q19 20 45 21Q60 21 67 32L49 30L27 40Z");
    paint("#3878d7", "M66 32Q86 62 53 70L35 71Q21 68 17 59L43 62Q64 58 66 32Z");
    paint("#263667", "M16 43Q28 38 62 41L63 52Q57 65 37 65Q17 65 16 43Z");
    paint(ink, "M17 44Q36 40 60 43L61 49L17 51Z");
    paint("#fff391", "M23 46L32 49V55L26 54ZM46 49L55 45L52 54L46 55Z");
    piece("#61ddf8", "M35 21L44 19L50 21L44 39L39 47L33 39Z");
    paint("#d1ffff", "M37 23L41 21L39 41L35 38Z");
    piece("#65e5fc", "M11 43L13 38Q26 34 36 40L39 43L42 39Q54 34 66 37L68 43Q52 41 43 48L42 60L38 64L34 60L33 48Q23 42 11 43Z");
    line("M20 32Q22 28 29 26", 3.4, paper);
    dot(ink, 69, 45, 6.8, 8);
    dot("#ffa93b", 69, 45, 4.2, 5);
    dot("#fff8b8", 68, 43, 1.9);
    // The shield has a gold bevel and a split enamel face.
    piece("#ffad32", "M50 57L71 47L93 54L92 69Q90 84 73 94Q54 89 50 71Z");
    paint("#ffe575", "M52 58L71 49L91 55L88 59L71 54L53 64Z");
    paint("#7d3b6a", "M55 60L71 53L88 57Q89 78 73 88Q56 83 55 60Z");
    paint("#227dcb", "M57 61L71 55L86 59Q86 76 73 86Q59 80 57 61Z");
    paint("#50d6fc", "M71 55L73 86Q59 80 57 61Z");
    paint("#ffef89", "M71 58L75 66L82 68L76 72L73 81L69 73L62 69L69 66Z");
    paint(paper, "M71 58L72 69H62L69 66Z");
    line("M54 59L62 55", 2.4, paper);
  });

  const fox = sticker((piece, paint, line, dot) => {
    // Curled flame tail with a golden inner tongue.
    piece("#fa4131", "M54 70C62 53 85 55 78 29Q89 32 89 46L94 40C98 73 86 91 57 87Z");
    paint("#ff9f23", "M61 75Q67 60 82 54L84 45Q90 55 85 63L92 58Q87 82 65 83Z");
    paint("#fff593", "M60 80Q65 67 76 66L80 57Q84 71 77 76L84 73Q78 83 60 83Z");
    piece("#9e3b54", "M24 73L44 75L34 91Q20 96 16 88Q15 83 24 80ZM46 77L63 72L71 86Q69 94 56 93Z");
    paint("#ffc592", "M19 87L29 85L32 90Q23 93 19 87ZM58 87Q63 84 69 87Q68 92 59 91Z");
    piece("#ff782c", "M25 54L53 52Q69 62 64 80Q48 89 27 78Z");
    paint("#fff5c8", "M30 61H56L47 82L43 77L39 81Z");
    piece("#ff8126", "M30 60Q19 54 11 62Q4 71 14 76Q24 77 30 67Z");
    paint("#843556", "M14 62Q20 66 17 74Q5 72 14 62Z");
    piece("#fa6b29", "M54 61Q60 57 66 65Q72 76 61 80Q51 79 50 73Z");
    paint("#783451", "M55 68Q61 66 66 71Q66 80 57 78Q50 76 55 68Z");
    // Tall pointed ears, two cream cheek tufts, and one raised brow.
    piece("#ff8528", "M12 38Q6 24 12 9Q28 12 35 23Q43 20 50 22Q60 9 73 6Q77 20 70 38L77 46L71 47L76 53Q62 68 42 68Q22 68 7 54L12 50L6 48Z");
    paint("#f54f2f", "M12 39L18 33Q29 35 36 44L45 49L53 40Q61 33 70 35L68 39L74 46L67 46L72 53Q60 65 38 65L10 54L16 49L9 47Z");
    paint("#863951", "M15 16Q24 19 29 27L16 34Q12 24 15 16ZM54 25Q62 16 69 13Q70 24 65 32Z");
    paint("#ffad88", "M17 23L24 29L17 32ZM61 26L67 19L65 30Z");
    paint("#fff3cb", "M10 53L17 49L12 46Q25 45 33 52L40 48L47 52Q58 43 71 45L65 50L73 52Q57 68 40 66Q23 65 10 53Z");
    paint("#ffcd87", "M16 57L29 60L25 56Q41 65 60 56L53 62L63 59Q39 74 16 57Z");
    paint(ink, "M21 38Q28 38 33 45L31 50Q25 51 24 44ZM48 43Q54 37 61 37L57 42Q56 49 50 48Z");
    dot(paper, 28.5, 43.5, 1.45);
    dot(paper, 53.5, 42, 1.45);
    paint(ink, "M35 51Q42 48 46 51L41 56Q37 55 35 51Z");
    line("M41 54Q42 61 49 55", 2);
    paint("#fff296", "M33 26L42 31L46 23L49 29L41 38Z");
    line("M17 15L22 18", 2.5, paper);
    line("M63 14L69 11", 2.5, paper);
  });

  const raven = sticker((piece, paint, line, dot) => {
    piece("#fe4481", "M39 52C28 64 17 46 6 61L15 63L8 72Q30 71 42 61Z");
    paint("#ac2b74", "M16 67Q22 61 35 60L24 65Z");
    piece("#ffc144", "M35 78L45 84L36 92L32 89L25 91Q21 86 35 78ZM54 82L64 76L77 87L70 87L71 92L57 89Z");
    piece("#6040b8", "M34 57L61 52L69 77L51 88L47 82L31 84L23 73Z");
    paint("#302660", "M35 66L60 59L66 76L53 84L51 77L39 78Z");
    line("M41 63L55 78M56 62L42 77", 3, "#a379ed");
    piece("#7353cb", "M29 57Q18 63 17 80L27 76L25 82Q41 79 40 63Z");
    paint("#433284", "M20 76L34 67L29 75L36 72L27 80L28 74Z");
    piece("#f93c76", "M24 52L65 48L61 64Q48 71 27 64Z");
    paint("#ff91a4", "M28 56L58 56Q49 62 31 62Z");
    // A raked crown and a midnight-blue mask.
    piece("#6144b7", "M14 36Q16 22 31 19L20 11Q32 7 45 14L40 6Q68 8 72 32L73 43L68 41Q66 58 45 61Q24 64 16 51L9 52L13 43L7 43Z");
    paint("#9971ef", "M16 33Q19 23 38 21L25 12L51 19L45 9Q61 13 67 26L56 21L58 26Q39 20 16 33Z");
    paint("#382b75", "M17 37Q31 31 41 39L67 28L69 40L64 37L65 46L57 56L25 57L16 48Z");
    paint(ink, "M14 36Q28 35 42 42Q55 34 68 30L65 41L61 40Q61 54 45 55L29 55L17 48Z");
    paint("#9bfcff", "M22 40L35 45L34 50Q23 50 22 40ZM48 45L61 38Q59 49 49 49Z");
    piece("#ffc748", "M32 52L41 45L52 50L43 62Z");
    paint("#f48239", "M41 48L43 60L50 51Z");
    paint("#ff4776", "M16 33L17 29L40 25L64 23L66 27L40 31Z");
    paint("#ffef9a", "M38 21L45 27L40 36L34 29Z");
    paint(paper, "M38 21L40 28L34 29Z");
    line("M29 14L36 16", 2.3, "#ded0ff");
    // Blade crosses the silhouette at a strong diagonal.
    piece("#83e9f6", "M62 65L94 23Q95 47 70 72Z");
    paint("#458ddb", "M67 67Q86 47 92 32Q89 52 70 70Z");
    line("M71 57L88 35", 2.4, paper);
    piece("#ff527b", "M61 65L70 72L55 91L48 85Z");
    piece("#ffc648", "M57 56L79 73L74 79L53 62Z");
    line("M58 60L73 72", 2.1, "#fff9a1");
    piece("#7554cf", "M49 73Q52 66 58 69Q68 75 63 81Q57 87 50 81Z");
    line("M54 72L59 76", 2, "#c0b3ff");
  });

  const spark = sticker((piece, paint, line, dot) => {
    piece("#ff9242", "M27 70Q40 76 41 86Q25 101 17 87Q15 80 27 70ZM61 81Q65 72 74 71Q89 79 81 88Q71 96 61 81Z");
    paint("#ffdc6b", "M20 83L28 79L36 85L25 86ZM70 77Q76 75 80 82L72 81Z");
    piece("#ffe241", "M14 52Q14 24 43 20L42 10L51 15L65 6L60 22Q84 27 86 52Q86 85 51 86Q17 86 14 52Z");
    paint("#ffac24", "M17 49C22 81 75 84 83 45C91 94 11 99 17 49Z");
    paint("#fff990", "M21 40Q25 26 45 24L45 16L51 20L60 11L56 25Q69 27 73 34Q46 24 21 40Z");
    piece("#ffdc24", "M26 42L7 27L11 47L6 48L23 66L20 49Z");
    paint("#ff9420", "M10 32L23 42L16 48L19 57L10 50L14 48Z");
    piece("#ffee42", "M72 48L92 22L89 41L94 41L77 66L79 48Z");
    paint("#ffb529", "M76 46L88 31L84 44L90 44L80 57L82 46Z");
    // Big dark eyes, a catch-light, and a charged-up grin.
    for (const x of [35, 65]) {
      dot(ink, x, 46, 7, 9);
      dot("#794387", x + 1, 50, 4, 2.8);
      dot(paper, x - 2, 42.5, 2.8);
      dot("#ff8638", x - (x < 50 ? 4 : -4), 59, 4.4, 2.6);
    }
    paint(ink, "M40 56Q49 59 60 55Q60 70 50 70Q41 70 40 56Z");
    paint("#ff6281", "M44 64Q50 59 56 64Q51 72 44 64Z");
    paint("#fffde7", "M51 25L43 34L50 34L47 44L58 31L52 31L55 25Z");
    line("M26 35L30 32", 3.2, paper);
    piece("#ffd837", "M18 62Q27 57 32 65Q35 76 24 76Q15 74 18 62ZM69 65Q77 57 84 60Q90 70 79 74Q69 76 69 65Z");
    line("M21 65L25 64M74 65L79 63", 2.8, paper);
  });

  const healer = sticker((piece, paint, line, dot) => {
    piece("#9ceadd", "M31 70L45 84Q40 96 26 92Q14 85 31 70ZM57 82L73 71Q87 87 72 92Q61 96 57 82Z");
    paint("#fff9e8", "M24 87Q28 79 37 86L36 91Q28 93 24 87ZM63 87Q70 80 77 87Q69 94 63 87Z");
    piece("#2ec2a0", "M30 57H69Q83 64 85 82L70 80L57 88L25 82L14 85Q18 65 30 57Z");
    paint("#0b8e97", "M24 68L38 65L68 66L76 78L50 85L24 79Z");
    piece("#89f3cd", "M21 41Q3 20 13 9Q24 -1 39 34L64 32Q80 8 91 21Q101 34 73 44Z");
    paint("#ff9fae", "M24 37Q10 17 18 14Q25 13 33 35ZM70 35Q83 19 87 25Q93 32 75 39Z");
    line("M15 13L18 11M81 21L85 21", 2.4, paper);
    piece("#77e9c6", "M13 52Q10 37 29 31Q46 23 69 30Q88 34 87 53Q88 70 52 71Q17 74 13 52Z");
    paint("#33bed1", "M15 50Q20 65 46 64Q78 64 85 48Q89 68 52 69Q19 73 15 50Z");
    paint("#fffbe5", "M19 52C19 42 34 37 40 43Q48 48 55 43C70 34 82 45 81 54Q78 69 50 68Q20 69 19 52Z");
    dot(ink, 34, 50, 4.5, 6.2);
    dot(ink, 65, 50, 4.5, 6.2);
    dot(paper, 33, 48, 1.7);
    dot(paper, 64, 48, 1.7);
    dot("#ff91ad", 27, 57, 5, 2.6);
    dot("#ff91ad", 72, 57, 5, 2.6);
    paint("#b45279", "M45 52Q50 50 54 52Q50 59 45 52Z");
    line("M42 56Q45 63 50 56Q55 63 58 56", 2.3);
    // A pair of leaves sprouts between the ears.
    piece("#9ada49", "M48 29Q32 30 30 15Q44 13 49 23Q50 7 68 6Q68 24 53 27L52 33H48Z");
    paint("#1caa6f", "M50 26L63 13Q61 22 50 26ZM47 27Q39 27 35 20Z");
    line("M54 17Q57 11 63 11", 2.7, "#ffffb9");
    piece("#ff5f84", "M34 68Q50 63 66 68L68 85Q51 92 32 86Z");
    paint("#d83770", "M35 82Q51 85 65 80L66 84Q50 90 34 85Z");
    paint(paper, "M47 68H53V73H59V79H53V85H47V79H41V73H47Z");
    piece("#b0ffe2", "M21 69Q27 62 35 69L37 76Q33 84 24 80Q18 77 21 69ZM63 72Q70 62 78 69Q84 79 71 81Q63 81 63 72Z");
    line("M24 70L27 69M69 70L73 69", 2.5, paper);
  });

  const drummer = sticker((piece, paint, line, dot) => {
    piece("#b968de", "M17 60L74 58L85 75L81 82Q96 87 88 92L66 91L36 91L12 93Q3 86 20 81L14 78Z");
    paint("#754aa6", "M17 73L78 65L81 77L73 87L29 86Z");
    line("M15 88L23 86M78 86L85 88", 2.8, "#ffb8f6");
    piece("#ff438c", "M58 21Q77 15 92 7L88 19L94 25L74 30Z");
    piece("#d187f1", "M19 34Q15 9 32 8Q44 7 49 19L54 19Q65 1 80 13Q88 21 82 35Q93 44 83 55Q71 69 47 67Q20 67 14 53Q10 43 19 34Z");
    paint("#ae56db", "M18 36L21 26L50 25L81 24L79 35Q83 57 61 62L24 56Z");
    paint("#ff63ad", "M19 31Q52 34 82 28L81 34Q52 42 18 36Z");
    for (const x of [34, 67]) {
      dot(ink, x, 25, 12, 12.5);
      dot("#fff7dc", x, 25, 9.5, 10);
      dot(ink, x + 1, 26, 5.6, 7);
      dot(paper, x, 23.5, 2);
    }
    dot("#ff89c4", 25, 43, 6, 4);
    dot("#ff89c4", 76, 43, 6, 4);
    dot(ink, 46, 38, 1.45);
    dot(ink, 54, 38, 1.45);
    paint("#fdd3f2", "M21 49Q50 54 81 47Q74 64 49 65Q28 64 21 49Z");
    paint(ink, "M28 43Q51 49 72 42Q62 61 49 61Q37 61 28 43Z");
    paint("#ff568a", "M38 53Q49 47 60 54Q50 62 38 53Z");
    // A hot-pink barrel drum, brass rims and crossed tension straps.
    piece("#f54280", "M25 68Q50 55 75 68L71 89Q48 98 28 89Z");
    line("M29 76L39 89L50 79L60 89L72 75", 3, "#ffe375");
    line("M30 87Q50 94 69 87", 3, "#ffb737");
    piece("#ffbd43", "M24 69C25 58 72 57 76 68L75 74Q51 85 25 75Z");
    dot("#fff0af", 50, 68, 22.5, 5.5);
    line("M38 66L48 65", 2.7, paper);
    piece("#ffa340", "M17 65L7 42L13 39L23 63ZM73 61L63 71L58 67L70 53Z");
    piece("#ffd742", "M6 38Q11 31 17 36Q23 42 15 48Q4 50 6 38ZM51 65Q53 56 62 59Q70 65 63 71Q52 75 51 65Z");
    line("M9 40L11 38M55 64L58 62", 3, paper);
    piece("#e08df9", "M11 61Q15 51 25 56Q34 65 25 71Q13 74 11 61ZM70 54Q78 44 86 54Q94 63 82 68Q68 70 70 54Z");
    line("M16 60L20 58M75 54L79 53", 3, "#ffe5ff");
  });

  const pieces = [guard, fox, raven, spark, healer, drummer];
  window.autoPiece = id => pieces[id] || pieces[0];
})();
