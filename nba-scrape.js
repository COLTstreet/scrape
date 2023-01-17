var request = require('request');
var cheerio = require('cheerio');
var cheerioTableparser = require('cheerio-tableparser');
const admin = require('firebase-admin');



//Service Account for access
var serviceAccount = {
  "type": "service_account",
  "project_id": "hoopfire-api",
  "private_key_id": "REDACTED",
  "private_key": "REDACTED",
  "client_email": "hoopfire-admin@hoopfire-api.iam.gserviceaccount.com",
  "client_id": "116333503444229940434",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://accounts.google.com/o/oauth2/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/hoopfire-admin%40hoopfire-api.iam.gserviceaccount.com"
}

//Init app
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

var db = admin.firestore();

//Make a request to KenPom url for HMTL
request('https://www.basketball-reference.com/leagues/NBA_2023.html#advanced-team', async function (error, response, html) {
  if (!error && response.statusCode == 200) {
    //Load HTML into Cheerio
    var $ = cheerio.load(html);

    //Load cheerio htl, into cheerioTableParser plugin
    cheerioTableparser($);

    var jsonData = [];
    var data = $("#advanced-team").parsetable(true, true, true);

    //Loop through matrix and created array of objects with associated properties
    for (var i = 1; i < data[0].length; i++) {
      var team = {
        "rank": data[0][i],
        "team": data[1][i],
        "wins": data[3][i],
        "losses": data[4][i],
        "oRtg": data[10][i],
        "dRtg": data[11][i],
        "pace": data[13][i]
      }
      jsonData.push(team);
      console.log(team.team);
    }
    //Remove initial elment bc its filled with the titles of the columns
    jsonData.splice(0, 1);

    const _datarwt = [];
    // //Loop through cleaned data and add to the FireStore
    for (var i = 0; i < jsonData.length; i++) {
      // var ref = db.collection('nba-teams').doc(jsonData[i].team);
      // ref.set(jsonData[i]);
      _datarwt.push(db.collection('nba-teams').doc(jsonData[i].team).set(jsonData[i]));
    }

    const _dataloaded = await Promise.all(_datarwt)
      .then(() => {
        response.send('NBA COMPLETE');
      })
      .catch((err) => {
        console.log(err);
      });
  }
});