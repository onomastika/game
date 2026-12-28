# MetroPunk U4 · управление жителем

После сбора группы запустите время и выберите свободного жителя в режиме «Глазами персонажа». Нажмите «Наблюдение», чтобы включить управление. W/S или ↑/↓ двигают тело, A/D или ←/→ поворачивают его. Перетаскивание меняет взгляд. Для совмещения взгляда с направлением ходьбы нажмите «Выровнять взгляд».

На обоих концах платформы пройдите через проём лестницы, поднимитесь до вестибюля и поверните вдоль коридора. Пока доступны Л3/Л4, В1/В2 и К1/К2 до следующих лестниц. При выходе в стратегический режим житель остаётся на месте. Для продолжения пути выберите его снова. Вне платформы поручения лагеря приостановлены до ручного возвращения. Основная симуляция продолжается, пока включено игровое время.

Общие координаты модели поступают в обе камеры. Окружение от первого лица пока упрощено. См. metropunk/audits/unified-world/u4/REPORT.md для ограничений и проверок.

## Unified Geometry U2

Platform, 80 columns and 9 benches now share a frozen canonical geometry registry, consumed by the original renderer, model navigation and first-person mesh. See metropunk/audits/unified-world/u2/REPORT.md. This is static source geometry, not runtime world editing.

## Unified resident U3

U3 uses shared `residentFrame` / `residentPose` from the actual L7.7c resident records for both views. The former first-person posture height constants and separate atlas selector were replaced. Pose eye heights are provisional calibrated visual anchors, not anatomical measurements; gaze is relative to body heading and persisted per resident. The application remains a draft until real browser/mobile acceptance. Refer to `metropunk/audits/unified-world/u3/REPORT.md` and `results.json` for the current scope and evidence; earlier limitations above remain except where superseded by U3.
