# Zareen — учёт заказов

Нужен Node.js 24+. Пароль задаётся в `.env` (образец — `.env.example`).

```
npm install
npm run build
npm start        # http://localhost:4100
```

С телефона в той же сети Wi-Fi: `http://<IP компьютера>:4100`.

- Разработка: `npm run dev` → http://localhost:5180
- Проверки: `npm test`, `npm run typecheck`
- Все данные лежат в файле `data/zareen.db`. Для резервной копии остановите приложение и скопируйте файл.
