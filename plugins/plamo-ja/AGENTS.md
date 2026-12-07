# plamo-ja

This plugin keeps Claude thinking and writing in English while displaying a Japanese translation from a local PLaMo 3 Translate server, so both the transcript and the context remain in English.

- The hooks download the model from Hugging Face at runtime under the PLaMo Community License rather than bundling it.
- The concept is inspired by kat0h's unlicensed gist; all code here is written from scratch without copying from it.
