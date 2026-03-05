# Configuration Nginx RTMP avec Webhooks

## Installer nginx-rtmp-module

```bash
sudo apt update
sudo apt install libnginx-mod-rtmp
```

## Configuration Nginx RTMP

Éditez `/etc/nginx/nginx.conf` et ajoutez ce bloc :

```nginx
rtmp {
    server {
        listen 1935;
        chunk_size 4096;

        application live {
            live on;
            record off;

            # Webhooks pour mettre à jour les stats en temps réel
            on_publish http://localhost:3000/api/trpc/webhook.onPublish;
            on_publish_done http://localhost:3000/api/trpc/webhook.onPublishDone;

            # Appel stats toutes les 5 secondes
            # Note: Nginx RTMP n'a pas de hook pour les stats en direct,
            # vous devez utiliser un script externe ou des pulls d'API côté frontend
        }
    }
}
```

## Format des webhooks

### onPublish (when stream starts)
```
POST http://localhost:3000/api/trpc/webhook.onPublish
Content-Type: application/json

{
  "streamKey": "abc123def456",
  "viewers": 0,
  "bitrate": 5000,
  "resolution": "1920x1080",
  "frameRate": 60
}
```

### onPublishDone (when stream stops)
```
POST http://localhost:3000/api/trpc/webhook.onPublishDone
Content-Type: application/json

{
  "streamKey": "abc123def456"
}
```

## Redémarrer Nginx

```bash
sudo nginx -t
sudo systemctl restart nginx
```

## Alternative: Script Python pour récupérer les stats

Si Nginx RTMP n'expose pas les stats directement, créez un script pour interroger
le contrôle RTMP de Nginx et appeler l'endpoint updateStats :

```python
#!/usr/bin/env python3
import requests
import subprocess
import json
import time

API_URL = "http://localhost:3000/api/trpc/webhook.updateStats"

def get_rtmp_stats():
    try:
        # Récupérer les stats via rtmpdump ou ffmpeg
        result = subprocess.run(
            ["ffmpeg", "-i", "rtmp://localhost/live", "-f", "null", "-"],
            capture_output=True,
            timeout=2
        )
        # Parser les résultats (implémentation custom selon votre format)
        return {"viewers": 0, "bitrate": 0}
    except:
        return {}

def post_stats(stream_key, stats):
    data = {
        "streamKey": stream_key,
        "viewers": stats.get("viewers", 0),
        "bitrate": stats.get("bitrate", 0),
        "resolution": stats.get("resolution"),
        "frameRate": stats.get("frameRate")
    }
    requests.post(API_URL, json=data)

if __name__ == "__main__":
    while True:
        stats = get_rtmp_stats()
        for stream_key in stats:
            post_stats(stream_key, stats[stream_key])
        time.sleep(5)
```

## Pour OBS et VLC

**OBS Studio:**
- Serveur: `rtmp://172.25.57.135/live`
- Clé de diffusion: `{stream_key}`

**VLC:**
- Média → Diffuser
- URL: `rtmp://172.25.57.135/live/{stream_key}`
