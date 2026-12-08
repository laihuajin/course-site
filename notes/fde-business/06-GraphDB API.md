# GraphDB API

## 实现查询

```python
from urllib.parse import quote

import httpx

from deal_pilot.config.graphdb_settings import graphdb_settings

sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>

SELECT ?类
WHERE {
    GRAPH dp:销售本体图 {
        ?类 a owl:Class .
    }
}
"""

username = graphdb_settings.username
password = graphdb_settings.password

auth = httpx.BasicAuth(username, password) if username and password else None
repository = quote(graphdb_settings.repository, safe="")
async with httpx.AsyncClient(
    base_url=graphdb_settings.url.rstrip("/") + "/",
    auth=auth,
    timeout=graphdb_settings.timeout,
) as client:
    response = await client.post(
        f"repositories/{repository}",
        data={"query": sparql},
        headers={"Accept": "application/sparql-results+json, application/ld+json"},
    )
    response.raise_for_status()
    result = response.json()

result
```

## 实现增删改

```python
sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

INSERT DATA {
    GRAPH dp:HTTPX练习图 {
        dp:HTTPX练习项目 rdfs:label "HTTPX 练习项目" .
    }
}
"""

username = graphdb_settings.username
password = graphdb_settings.password

auth = httpx.BasicAuth(username, password) if username and password else None
repository = quote(graphdb_settings.repository, safe="")
async with httpx.AsyncClient(
    base_url=graphdb_settings.url.rstrip("/") + "/",
    auth=auth,
    timeout=graphdb_settings.timeout,
) as client:
    response = await client.post(
        f"repositories/{repository}/statements",
        data={"update": sparql},
    )
    response.raise_for_status()
```

```python
sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>

DROP GRAPH dp:HTTPX练习图
"""

async with httpx.AsyncClient(
    base_url=graphdb_settings.url.rstrip("/") + "/",
    auth=auth,
    timeout=graphdb_settings.timeout,
) as client:
    response = await client.post(
        f"repositories/{repository}/statements",
        data={"update": sparql},
    )
    response.raise_for_status()
```

## 使用封装过后的两个函数

```python
from deal_pilot.utils.ontology import execute_sparql, execute_sparql_update

sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>

SELECT ?类
WHERE {
    GRAPH dp:销售本体图 {
        ?类 a owl:Class .
    }
}
"""

result = await execute_sparql(sparql)
result
```

```python
sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

INSERT DATA {
    GRAPH dp:HTTPX练习图 {
        dp:HTTPX练习项目 rdfs:label "HTTPX 练习项目" .
    }
}
"""

await execute_sparql_update(sparql)
```

```python
sparql = """
PREFIX dp: <https://duyiedu.com/deal-pilot#>

DROP GRAPH dp:HTTPX练习图
"""

await execute_sparql_update(sparql)
```
