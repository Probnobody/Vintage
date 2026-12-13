# Local lookbook previews on Apple silicon

Use the project styling brief and approved adult model references. Keep originals, model weights, private drafts and SKU notes outside the public repository. Run these tools from a private output folder. Both commands use temporary JPEG copies and preserve the inputs.

## Outfit preview

Set HWV_STUDIO to an isolated Python 3.12 virtual environment with mflux 0.24.0 installed. By default the scripts look for .hwv-studio in the project root. Download [MLX FLUX.2 Klein 4B 4-bit](https://huggingface.co/mlx-community/flux2-klein-4b-4bit) into its klein subfolder with the text_encoder, tokenizer, transformer and vae directories intact. Generation runs offline.

```sh
/path/to/tools/lookbook/style.zsh 'Swap the jacket for the one in photo 2. Keep the rest of the outfit.' model.jpg jacket.jpg
```

Pass one adult model photo followed by one to four clothing references. The command uses a fixed seed and a 640 × 800 preview. Check facial consistency, hands, proportions, fabric, closures, print and shoes at full size. Reject altered garment details. Use AI-styled lookbook disclosure and genuine product photos alongside approved social artwork.

## Photo review and caption draft

Install Ollama and run `ollama pull qwen3-vl:4b-instruct`. The command uses macOS sips, Python 3 and the local Ollama chat API. Pass a real garment detail first and one or two styling previews.

```sh
/path/to/tools/lookbook/review.zsh detail.jpg mirror.png street.png
```

Read the saved draft against the originals. Check every statement before use. Neither tool publishes anything. Marketplace galleries use actual photographs only.

## Finder

Double-click Lookbook.command to choose a model and garment or review one portrait. The launcher puts results in Downloads/Holliewood and Vine - Private previews. Supply a verified garment detail in the review dialog if available. For the command line set HWV_DETAIL to the same note. Run one job at a time on memory-constrained Macs.
