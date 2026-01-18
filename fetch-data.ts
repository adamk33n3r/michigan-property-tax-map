import * as cheerio from 'cheerio';
import path from 'path';
import fs from 'fs';

const SITE_URL = "https://treas-secure.state.mi.us/ptestimator";

const LOCAL_UNITS_URL = "https://treas-secure.state.mi.us/ptestimator/Home/GetAllLocalUnitsByCounty?countyCode=";//&_=1767672088447";
const SCHOOL_DISTRICT_URL = (countyCode: string, localUnitCode: string, subUnitCode: string) => `https://treas-secure.state.mi.us/ptestimator/Home/GetAllSchoolDistricts?countyCode=${countyCode}&localUnitCode=${localUnitCode}&subUnitCode=${subUnitCode}`;
const PROP_URL = (countyCode: string, localUnitCode: string, subUnitCode: string, schoolDistrictCode: string) => `https://treas-secure.state.mi.us/ptestimator/Home/GetPropertyTaxGridData?countyCode=${countyCode}&localUnitCode=${localUnitCode}&subUnitCode=${subUnitCode}&schoolDistrictCode=${schoolDistrictCode}&isToggleSortByDistance=false&withinRange=0&sortByDistanceCountyCode=&sortByDistanceLocalUnitCode=0`;//"&_=1767672088450";

enum TypeCode {
    TOWNSHIP = '1',
    CITY = '2',
}

interface LocalUnit {
    countyCode: string;
    localUnitCode: string;
    subUnitCode: string;
    name: string;
    typeCode: TypeCode;
    countyCodeNavigation: null;
    subUnitCodeNavigation: null;
    typeCodeNavigation: null;
    tblMillageRates: [];
}

interface SchoolDistrict {
    schoolDistrictCode: string;
    name: string;
    tblMillageRates: unknown[];
}

interface Result {
    countyCode: string;
    countyName: string;
    localUnitCode: string;
    localUnitName: string;
    localUnitTypeCode: string;
    subUnitCode: string;
    schoolDistrictCode: string;
    schoolDistrictName: string;
    homeSteadMillageRate: number;
    nonHomeSteadMillageRate: number;
    countyList: null;
}

interface Option {
    value: string;
    text: string;
}

async function getLocalUnits(countyCode: string): Promise<LocalUnit[]> {
    const res = await fetch(LOCAL_UNITS_URL + countyCode);
    const data = await res.json() as LocalUnit[];
    return data;
}

async function getSchoolDistricts(countyCode: string, localUnitCode: string, subUnitCode: string): Promise<SchoolDistrict[]> {
    const res = await fetch(SCHOOL_DISTRICT_URL(countyCode, localUnitCode, subUnitCode));
    const data = await res.json() as SchoolDistrict[];
    return data;
}

async function delay(ms: number) { return new Promise(resolve => setTimeout(resolve, ms)); }

interface MilData {
    county: string;
    localUnit: string;
    mils: number;
}

async function main() {
    const pageRes = await fetch(SITE_URL);
    const page = await pageRes.text();
    const $ = cheerio.load(page);
    const options: Option[] = $('select#ddlCounty option').map((_, element) => {
        const $el = $(element);
        const value = $el.val();
        const text = $el.text();
        return {
            value: typeof value === 'string' ? value : '',
            text,
        };
    }).filter((_, opt) => opt.value.length > 0).get();

    const countyData: MilData[] = [];
    for (const county of options) {
        console.log('working on county:', county);
        const localUnits = await getLocalUnits(county.value);
        console.log('localUnits found:', localUnits.length);
        // console.log('localUnits:', localUnits);

        await delay(100);
        const lus = await Promise.all(localUnits.map(async lu => {
            console.log('  working on local unit:', lu.name);
            const schoolDistricts = await getSchoolDistricts(county.value, lu.localUnitCode, lu.subUnitCode);
            // console.log('schoolDistricts:', schoolDistricts);
            const schoolDistrict = schoolDistricts[0];
            if (!schoolDistrict) {
                console.log('    no school district found, skipping');
                return { county: county.text, localUnit: lu.name, mils: 0 };
            }
            const res = await (await fetch(PROP_URL(county.value, lu.localUnitCode, lu.subUnitCode, schoolDistrict.schoolDistrictCode))).json() as [Result];
            const mils = res[0].homeSteadMillageRate;
            console.log(mils, Math.round(mils * 150000 / 1000));
            return {
                county: county.text,
                localUnit: lu.name,
                mils,
            };
        }));
        countyData.push(...lus);
    }
    return countyData;
}

const res = await main();
fs.writeFileSync(path.join('./public', 'mils.json'), JSON.stringify(res, null, 2), 'utf-8');
