# {{ .Title }}

- Date: {{ .Date.Format "2006-01-02" }}
- URL: {{ .Permalink }}
{{- with .Description }}
- Description: {{ . }}
{{- end }}
{{- with .Params.tags }}
- Tags: {{ delimit . ", " }}
{{- end }}

{{ .RawContent }}
