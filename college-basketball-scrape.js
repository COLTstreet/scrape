var request = require('request');
var cheerio = require('cheerio');
var cheerioTableparser = require('cheerio-tableparser');
const axios = require('axios');
const requestP = require('request-promise');
const admin = require('firebase-admin');


//Init app (credentials come from GOOGLE_APPLICATION_CREDENTIALS)
admin.initializeApp({
  credential: admin.credential.applicationDefault()
});

var db = admin.firestore();

const scrapeNCAA = async () => {
  try {

    const API_KEY = '23f4e9c6c8768dce74cb520cd744db10'
    const url = 'https://kenpom.com';
    const res = await axios('http://api.scraperapi.com/', {
      params: {
        'url': url,
        'api_key': API_KEY,
      },
      headers: {
        'Accept-Encoding': 'application/json',
      }
    })
    let $ = cheerio.load(res.data);

    //Load cheerio htl, into cheerioTableParser plugin
    cheerioTableparser($);

    var jsonData = [];
    var data = $("#ratings-table").parsetable(true, true, true);

    //Loop through matrix and created array of objects with associated properties
    for (var i = 0; i < data[0].length; i++) {
      var team = {
        "rank": data[0][i],
        "team": data[1][i].replace(/\d+/g, '').trim(),
        "conference": data[2][i],
        "winLoss": data[3][i],
        "adjEM": data[4][i],
        "adjO": data[5][i],
        "adjD": data[7][i],
        "adjT": data[9][i],
        "luck": data[11][i],
        "oppO": data[15][i],
        "oppD": data[17][i]
      }
      jsonData.push(team);
    }

    //Due to the nature of the table at KenPom, some data cleanup is needed
    //Loop backwards and remove items that meet the criteria
    var i = jsonData.length
    while (i--) {
      if (jsonData[i].rank === "" || jsonData[i].rank === "Rank") {
        jsonData.splice(i, 1);
      }
    }

    const _datarwt = [];
    // //Loop through cleaned data and add to the FireStore
    for (var i = 0; i < jsonData.length; i++) {
      _datarwt.push(db.collection('college-teams').doc(jsonData[i].team).set(jsonData[i]))
    }

    const _dataloaded = await Promise.all(_datarwt)
      .then(() => {
        console.log('NCAA COMPLETE')
      })
      .catch((err) => {
        console.log(err);
      });

  } catch (e) {
    console.log(e);
    return e
  }
};

scrapeNCAA();