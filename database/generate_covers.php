<?php
/**
 * One-off helper: generate simple placeholder cover images (PNG) for each
 * seed game using PHP GD. Real image files let the browser display covers and
 * let us exercise the upload/replace workflow with genuine images.
 *
 * Run once:  php database/generate_covers.php
 */

$seedPath = __DIR__ . '/seed.json';
$outDir   = __DIR__ . '/../public/img/covers';

$games = json_decode(file_get_contents($seedPath), true);
if (!is_array($games)) {
    fwrite(STDERR, "Could not read seed.json\n");
    exit(1);
}

// A small palette so each cover looks distinct.
$palette = [
    [26, 58, 92], [40, 110, 70], [120, 40, 80], [150, 90, 20], [30, 90, 120],
    [90, 50, 130], [120, 60, 40], [40, 80, 60], [100, 40, 40], [50, 70, 110],
];

$w = 300;
$h = 300;

foreach ($games as $i => $game) {
    $im = imagecreatetruecolor($w, $h);
    $c  = $palette[$i % count($palette)];
    $bg = imagecolorallocate($im, $c[0], $c[1], $c[2]);
    imagefilledrectangle($im, 0, 0, $w, $h, $bg);

    $white = imagecolorallocate($im, 255, 255, 255);

    // Wrap the title across lines so long names stay on the cover.
    $words = explode(' ', $game['title']);
    $lines = [];
    $line  = '';
    foreach ($words as $word) {
        if (strlen($line . ' ' . $word) > 14) {
            $lines[] = trim($line);
            $line = $word;
        } else {
            $line = trim($line . ' ' . $word);
        }
    }
    if ($line !== '') {
        $lines[] = $line;
    }

    $startY = (int) ($h / 2 - count($lines) * 10);
    foreach ($lines as $n => $text) {
        $x = (int) (($w - strlen($text) * 9) / 2);
        imagestring($im, 4, $x, $startY + $n * 20, $text, $white);
    }
    imagestring($im, 2, 10, $h - 24, 'placeholder cover', $white);

    $target = $outDir . '/' . $game['image'];
    imagepng($im, $target);
    echo "wrote $target\n";
}

echo "Done. Generated " . count($games) . " covers.\n";
