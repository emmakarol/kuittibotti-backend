const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.post("/extract-receipt", async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  console.log('API KEY status:', apiKey ? `löytyy, alkaa: ${apiKey.substring(0, 15)}` : 'PUUTTUU');

  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Kuva puuttuu' });
    }

    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-5",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: "image/jpeg",
                  data: imageBase64,
                },
              },
              {
                type: "text",
                text: `Analysoi tämä kuitti ja palauta VAIN JSON ilman muuta tekstiä:
{
  "kauppa": "kaupan tai myyjän nimi",
  "ytunnus": "myyjän Y-tunnus muodossa 1234567-8 (7 numeroa, viiva, 1 numero), tai tyhjä string jos ei näy tai et ole varma",
  "summa": "kokonaissumma euroissa esim 12.50",
  "alv_summa": "ALV:n osuus euroissa esim 2.90, tai tyhjä string jos ei näy",
  "alv_prosentti": "alv-prosentti esim 24, tai tyhjä string jos ei näy",
  "kategoria": "yksi näistä: Toimistotarvikkeet, Matkakulut, Edustus, Ateria, Puhelin, Kalusto, Muu",
  "vahennyskelpoinen": "100% tai 50% tai 0%",
  "paiva": "päivämäärä muodossa DD.MM.YYYY, tai tyhjä string jos ei näy",
  "kuitinnumero": "kuitin tai laskun numero, tai tyhjä string jos ei näy",
  "maksutapa": "Käteinen, Kortti, Lasku tai tyhjä string jos ei näy",
  "lisatiedot": "",
  "tuotteet": [
    {
      "id": "juokseva numero alkaen 1",
      "nimi": "tuotteen nimi",
      "hinta": "hinta euroissa esim 8.90",
      "alv_prosentti": "alv-prosentti esim 24"
    }
  ]
}
TÄRKEÄÄ: Y-tunnus on muodossa 1234567-8. Jos näet vain kuitinnumeron tai muun numeron, laita ytunnus tyhjäksi.
Jos yksittäisiä tuoterivejä ei näy kuitilla, palauta tuotteet-listaan yksi rivi koko ostoksesta.`,
              },
            ],
          },
        ],
      },
      {
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
      }
    );

    res.json({ content: response.data.content });
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

app.listen(3000, '0.0.0.0', () => {
  console.log('Backend käynnissä portissa 3000');
});