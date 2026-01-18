import fs from 'fs';
import path from 'path';
import type {FeatureCollection, MultiPolygon, Polygon} from 'geojson'
import * as turf from '@turf/turf';

function process() {
    console.log('Processing spatial join...');

    const townships = JSON.parse(fs.readFileSync(path.join('./public', 'Township.geojson'), 'utf-8')) as FeatureCollection<Polygon | MultiPolygon>;
    const counties = JSON.parse(fs.readFileSync(path.join('./public', 'County.geojson'), 'utf-8')) as FeatureCollection<Polygon | MultiPolygon>;

    const enrichedFeatures = townships.features.map((township) => {
        const center = turf.center(township);
        const foundCounty = counties.features.find((county) => {
            return turf.booleanPointInPolygon(center, county);
        });

        if (foundCounty) {
            township.properties!.county = foundCounty.properties!.Name;
        } else {
            township.properties!.county = 'Unknown';
        }

        return township;
    });

    const newGeoJSON = {
        type: 'FeatureCollection',
        features: enrichedFeatures,
    };

    console.log('Spatial join completed.');

    fs.writeFileSync(path.join('./public', 'Townships_with_Counties.geojson'), JSON.stringify(newGeoJSON), 'utf-8');
}

process();
