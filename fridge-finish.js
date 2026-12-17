// Illustrative appliance finishes, independent of the apartment package.
export const finishes = {
  ivory:  {name:'웜 아이보리', color:'#fff3dc', metal:.055},
  beige:  {name:'샌드 베이지', color:'#dfc5a9', metal:.08},
  sage:   {name:'세이지 그린', color:'#aec4b7', metal:.075},
  silver: {name:'실버', color:'#c2c5c2', metal:.26}
};
export function finishFor(key){
  return Object.hasOwn(finishes,key)?finishes[key]:finishes.ivory;
}
