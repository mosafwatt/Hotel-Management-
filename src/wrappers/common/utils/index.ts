import * as _ from 'lodash';

export function buildUrl(urlStr: string, params: object): string {
    if (_.isEmpty(params)) {
        return urlStr;
    }

    const querString = Object.entries(params)
        .filter(([_, value]) => value !== undefined && value !== null)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
        .join('&');

        const separator = urlStr.includes('?') ? '&' : '?';
    return `${urlStr}${separator}${querString}`;
}