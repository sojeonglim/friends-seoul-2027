"""Hypothesis 공개 주석을 200개씩 끝까지 받아 하나의 JSON으로 저장한다.

사용법: python3 study-1/fetch_annotations.py /tmp/annotations.json
"""
import json
import sys
import urllib.parse
import urllib.request

API = 'https://api.hypothes.is/api/search'
PAGE = 'https://sojeonglim.github.io/friends-seoul-2027/'


def fetch_all():
    rows, seen, after = [], set(), ''
    for _ in range(50):
        q = {'uri': PAGE, 'group': '__world__', 'limit': 200, 'sort': 'created', 'order': 'asc'}
        if after:
            q['search_after'] = after
        req = urllib.request.Request(API + '?' + urllib.parse.urlencode(q), headers={'Accept': 'application/json'})
        page = json.load(urllib.request.urlopen(req))['rows']
        for r in page:
            if r['id'] not in seen:
                seen.add(r['id'])
                rows.append(r)
        if len(page) < 200:
            break
        after = page[-1]['created']
    return rows


if __name__ == '__main__':
    rows = fetch_all()
    json.dump({'total': len(rows), 'rows': rows}, open(sys.argv[1], 'w'), ensure_ascii=False)
    print(len(rows), 'annotations')
