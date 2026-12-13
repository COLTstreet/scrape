var cheerio = require('cheerio');
var axios = require('axios');
var cheerioTableparser = require('cheerio-tableparser');
const admin = require('firebase-admin');



//Init app (credentials come from GOOGLE_APPLICATION_CREDENTIALS)
admin.initializeApp({
  credential: admin.credential.applicationDefault()
});

var db = admin.firestore();

const config = {
  headers: {
    'Accept-Encoding': 'application/json',
  }
};

const scrapeNBA = async () => {
  try {
    const res = await axios.get('https://www.basketball-reference.com/leagues/NBA_2023.html#advanced-team', config)

    //Load HTML into Cheerio
    var $ = cheerio.load(res.data);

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
      // console.log(team.team);
    }
    //Remove initial elment bc its filled with the titles of the columns
    jsonData.splice(0, 1);

    const _datarwt = [];
    // //Loop through cleaned data and add to the FireStore
    for (var i = 0; i < jsonData.length; i++) {
      _datarwt.push(db.collection('nba-teams').doc(jsonData[i].team).set(jsonData[i]));
    }

    const _dataloaded = await Promise.all(_datarwt)
      .then(() => {
        console.log('NBA COMPLETE')
      })
      .catch((err) => {
        console.log(err);
      });
  } catch (err) {
    // Handle Error Here
    console.error(err);
  }
};

scrapeNBA();